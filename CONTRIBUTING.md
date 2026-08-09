# Contributing to SyncCycle

Thanks for helping. SyncCycle stays calm, private, and honest — same for contributions.

## Before you start

1. Skim [`README.md`](./README.md) for setup and product scope.
2. Open an issue first for larger changes so we can align on scope.
3. Prefer editing the main app under `src/` (not nested design sandboxes) for production features.

## How to contribute

1. Fork the repo and create a focused branch.
2. Match existing patterns in `src/`. Prefer small diffs.
3. Do not commit `.env`, `.env.local`, or secrets. Use [`.env.example`](./.env.example) as the template.
4. Server-only secrets must **not** use the `VITE_` prefix.
5. Run `npm run lint` and `npm run build` before opening a PR.
6. Fill out the pull request template — say what changed and why.

## Product UX

SyncCycle is a cycle & wellness companion. Keep flows calm and clear. Do not overpromise medical outcomes. Avoid noisy UI, cluttered dashboards, and scaffold branding.

## Issues

- Bugs → use the bug report template
- Ideas → use the feature request template
- Security → see [`SECURITY.md`](./SECURITY.md) (do not file public issues for vulnerabilities)

## Conduct

By participating, you agree to the [Code of Conduct](./CODE_OF_CONDUCT.md).

Questions: amaaralisyed2011@gmail.com · in-app support email: support@synccycle.app
