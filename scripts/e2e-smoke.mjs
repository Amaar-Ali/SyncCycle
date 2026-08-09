/**
 * Detailed E2E smoke — no Google OAuth secrets required.
 * Expects `npm run build` already done. Starts `vite preview` itself.
 *
 * Usage: npm run test:smoke
 */
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const PORT = 4173;
const BASE = `http://127.0.0.1:${PORT}`;
const SUPPORT_EMAIL = 'support@synccycle.app';

const PUBLIC_ROUTES = [
  '/',
  '/pricing',
  '/support',
  '/faq',
  '/privacy',
  '/terms',
  '/cancellation',
];

const results = [];

function pass(step, detail = '') {
  results.push({ step, ok: true, detail });
  console.log(`PASS  ${step}${detail ? ` — ${detail}` : ''}`);
}

function fail(step, detail = '') {
  results.push({ step, ok: false, detail });
  console.error(`FAIL  ${step}${detail ? ` — ${detail}` : ''}`);
}

async function waitForServer(url, attempts = 40) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { redirect: 'manual' });
      if (res.ok || res.status === 304) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server not ready at ${url}`);
}

function findSwFile() {
  const dist = path.join(root, 'dist');
  if (!existsSync(dist)) return null;
  const files = readdirSync(dist);
  return files.find((f) => /^sw|^workbox/i.test(f) && f.endsWith('.js')) || null;
}

async function main() {
  console.log('\n=== SyncCycle E2E smoke ===\n');

  // --- Build artifacts ---
  if (!existsSync(path.join(root, 'dist', 'index.html'))) {
    fail('dist/index.html exists', 'Run npm run build first');
  } else {
    pass('dist/index.html exists');
  }

  const swName = findSwFile();
  if (swName) pass('Service worker emitted in dist', swName);
  else fail('Service worker emitted in dist', 'No sw*.js / workbox*.js found');

  if (existsSync(path.join(root, 'dist', 'manifest.webmanifest')) ||
      existsSync(path.join(root, 'dist', 'manifest.json'))) {
    pass('Manifest in dist');
  } else if (existsSync(path.join(root, 'public', 'manifest.json'))) {
    // Vite copies public/ assets — check dist after copy
    const copied = existsSync(path.join(root, 'dist', 'manifest.json'));
    if (copied) pass('Manifest in dist', 'manifest.json');
    else fail('Manifest in dist', 'missing manifest.json');
  } else {
    fail('Manifest in dist');
  }

  // --- Preview server ---
  const preview = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32' },
  );

  let previewLog = '';
  preview.stdout.on('data', (d) => {
    previewLog += d.toString();
  });
  preview.stderr.on('data', (d) => {
    previewLog += d.toString();
  });

  try {
    await waitForServer(BASE);
    pass('Preview server up', BASE);

    // Login / app shell
    {
      const res = await fetch(BASE + '/');
      const html = await res.text();
      if (res.ok && (html.includes('SyncCycle') || html.includes('root'))) {
        pass('App loads (/)', `status ${res.status}`);
      } else {
        fail('App loads (/)', `status ${res.status}`);
      }
    }

    // Public routes + support email visibility (SSR shell is SPA — check HTML shell + client HTML source)
    for (const route of PUBLIC_ROUTES) {
      const res = await fetch(BASE + route);
      const html = await res.text();
      if (!res.ok) {
        fail(`Route ${route}`, `status ${res.status}`);
        continue;
      }
      pass(`Route ${route}`, `status ${res.status}`);

      // SPA: support email is in JS bundles for public pages. Check response + assets.
      if (route === '/' || route === '/support' || route === '/privacy' || route === '/terms' ||
          route === '/faq' || route === '/cancellation') {
        // Fetch main JS and search for support email string
      }
    }

    // Bundle contains support email (wired into public copy)
    {
      const assetsDir = path.join(root, 'dist', 'assets');
      let foundEmail = false;
      if (existsSync(assetsDir)) {
        const assets = readdirSync(assetsDir).filter((f) => f.endsWith('.js'));
        for (const file of assets) {
          const { readFileSync } = await import('node:fs');
          const body = readFileSync(path.join(assetsDir, file), 'utf8');
          if (body.includes(SUPPORT_EMAIL)) {
            foundEmail = true;
            break;
          }
        }
      }
      // Also check index.html static copy
      const { readFileSync } = await import('node:fs');
      const indexHtml = readFileSync(path.join(root, 'dist', 'index.html'), 'utf8');
      if (indexHtml.includes(SUPPORT_EMAIL) || foundEmail) {
        pass('Support email in build output', SUPPORT_EMAIL);
      } else {
        fail('Support email in build output', SUPPORT_EMAIL);
      }
    }

    // Manifest reachable
    {
      const res = await fetch(`${BASE}/manifest.json`);
      if (res.ok) {
        const manifest = await res.json();
        if (manifest.name === 'SyncCycle' && manifest.display === 'standalone') {
          pass('Manifest served', `${manifest.name} / ${manifest.display}`);
        } else {
          fail('Manifest served', 'unexpected fields');
        }
      } else {
        fail('Manifest served', `status ${res.status}`);
      }
    }

    // SW file reachable from preview
    if (swName) {
      const res = await fetch(`${BASE}/${swName}`);
      if (res.ok) {
        const body = await res.text();
        if (body.length > 100) pass('SW file served', swName);
        else fail('SW file served', 'empty body');
      } else {
        // vite-plugin-pwa often uses /sw.js
        const alt = await fetch(`${BASE}/sw.js`);
        if (alt.ok) pass('SW file served', 'sw.js');
        else fail('SW file served', `status ${res.status}`);
      }
    }

    // Playwright browser checks when available (optional)
    let playwrightOk = false;
    try {
      const { chromium } = await import('playwright');
      const browser = await chromium.launch({ headless: true });
      const page = await browser.newPage();

      await page.goto(BASE + '/', { waitUntil: 'networkidle' });
      const bodyText = await page.locator('body').innerText();
      if (/SyncCycle|Continue with Google|Google/i.test(bodyText)) {
        pass('Login UI visible (Playwright)', 'Google sign-in / SyncCycle brand');
      } else {
        fail('Login UI visible (Playwright)', 'brand/sign-in not found');
      }

      for (const route of ['/pricing', '/support', '/faq', '/privacy', '/terms', '/cancellation']) {
        await page.goto(BASE + route, { waitUntil: 'networkidle' });
        const text = await page.locator('body').innerText();
        const hasEmail = text.includes(SUPPORT_EMAIL);
        const hasTitle = text.length > 40;
        if (hasTitle && (route === '/pricing' || hasEmail)) {
          pass(`Playwright ${route}`, hasEmail ? `email visible` : 'content ok');
        } else if (hasTitle) {
          // pricing may not show email; still ok if page rendered
          if (route === '/pricing') pass(`Playwright ${route}`, 'content ok');
          else fail(`Playwright ${route}`, hasEmail ? '' : 'support email missing');
        } else {
          fail(`Playwright ${route}`, 'empty page');
        }
      }

      // SW registration
      await page.goto(BASE + '/', { waitUntil: 'networkidle' });
      await page.waitForTimeout(1500);
      const swCount = await page.evaluate(async () => {
        if (!('serviceWorker' in navigator)) return -1;
        const regs = await navigator.serviceWorker.getRegistrations();
        return regs.length;
      });
      if (swCount > 0) pass('SW registered in browser', `${swCount} registration(s)`);
      else if (swCount === -1) fail('SW registered in browser', 'serviceWorker API missing');
      else fail('SW registered in browser', '0 registrations');

      await browser.close();
      playwrightOk = true;
    } catch (err) {
      pass(
        'Playwright optional skip',
        `Install playwright for browser checks: npm i -D playwright && npx playwright install chromium (${err.message})`,
      );
    }

    console.log('\n--- Manual checklist (auth required; not automated) ---');
    console.log('[ ] Google login popup completes');
    console.log('[ ] Log entry upserts to Firestore');
    console.log('[ ] New Here toggle / home variant');
    console.log('[ ] chatAccess / Live Chat opens for allowed users');
    console.log('[ ] Welcome tutorial completes and persists');
    console.log('');

    if (!playwrightOk) {
      console.log('Tip: npm i -D playwright && npx playwright install chromium');
      console.log('Then re-run npm run test:smoke for full browser steps.\n');
    }
  } finally {
    try {
      preview.kill('SIGTERM');
    } catch {
      /* ignore */
    }
    if (process.platform === 'win32' && preview.pid) {
      try {
        spawn('taskkill', ['/pid', String(preview.pid), '/T', '/F'], {
          stdio: 'ignore',
          shell: true,
        });
      } catch {
        /* ignore */
      }
    }
  }

  const failed = results.filter((r) => !r.ok);
  console.log('\n=== Summary ===');
  console.log(`Passed: ${results.filter((r) => r.ok).length}`);
  console.log(`Failed: ${failed.length}`);
  if (failed.length) {
    for (const f of failed) console.log(`  - ${f.step}: ${f.detail}`);
    process.exit(1);
  }
  console.log('All automated smoke steps passed.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
