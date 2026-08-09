import { useState } from 'react';
import { Link } from 'react-router-dom';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '@/config/firebase';
import { useToast } from '@/hooks/use-toast';
import { PillButton } from '@/components/layout-primitives';
import { SyncCycleLogo } from '@/components/SyncCycleLogo';
import Footer from '@/components/Footer';
import {
  JsonLd,
  organizationSchema,
  softwareApplicationSchema,
} from '@/components/JsonLd';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '@/config/support';

const Login = () => {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);
      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        toast({
          title: 'Sign in failed',
          description: 'Something went wrong. Please try again.',
          variant: 'destructive',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col">
      <JsonLd data={[organizationSchema, softwareApplicationSchema]} />
      <div className="hero-wash absolute inset-0" />
      <div className="pointer-events-none absolute -left-20 top-10 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-40 h-72 w-72 rounded-full bg-lavender/25 blur-3xl" />

      <main className="relative z-10 flex flex-1 flex-col justify-end px-5 pb-8 pt-16 sm:justify-center">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-10 text-center sm:mb-12">
            <SyncCycleLogo size={64} className="mx-auto mb-5 shadow-float" />
            <h1 className="display text-[2.75rem] text-foreground">SyncCycle</h1>
            <p className="mx-auto mt-3 max-w-xs text-[0.9375rem] font-medium text-foreground/70">
              Track your cycle with clarity. Share care with someone you trust.
            </p>
            <p className="mx-auto mt-2 max-w-sm text-[0.75rem] text-muted-foreground">
              Free to use — no paid plans currently. Wellness tracking only; not medical advice.
            </p>
          </div>

          <div className="soft-card space-y-4 p-6">
            <p className="text-center text-lg font-extrabold tracking-tight">Welcome back</p>
            <p className="text-center text-[0.8125rem] text-muted-foreground">
              Sign in to sync your logs, predictions, and partner chat.
            </p>
            <PillButton
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              variant="dark"
              className="w-full !h-13"
            >
              {isLoading ? 'Signing in…' : 'Continue with Google'}
            </PillButton>
            <p className="text-center text-[0.7rem] text-muted-foreground">
              Private by default. Your data stays in your account.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2 text-center">
            {[
              { t: 'Track', d: 'Flow & mood' },
              { t: 'Understand', d: 'Phases' },
              { t: 'Share', d: 'Partner care' },
            ].map((x) => (
              <div key={x.t} className="soft-card !rounded-2xl px-2 py-3">
                <p className="text-[0.75rem] font-extrabold">{x.t}</p>
                <p className="text-[0.65rem] text-muted-foreground">{x.d}</p>
              </div>
            ))}
          </div>

          {/* Crawlable plain-text answers (visible on all viewports for SEO; footer stays desktop-only) */}
          <div className="mt-8 space-y-2 text-center text-[0.7rem] leading-relaxed text-muted-foreground">
            <p>
              <Link className="underline hover:text-foreground" to="/pricing">
                Pricing
              </Link>
              {' · '}
              <Link className="underline hover:text-foreground" to="/support">
                Support
              </Link>
              {' · '}
              <Link className="underline hover:text-foreground" to="/faq">
                FAQ
              </Link>
              {' · '}
              <Link className="underline hover:text-foreground" to="/cancellation">
                Cancellation
              </Link>
              {' · '}
              <a className="underline hover:text-foreground" href={SUPPORT_MAILTO}>
                {SUPPORT_EMAIL}
              </a>
            </p>
            <p className="sr-only">
              SyncCycle is free with no paid subscriptions. Customer support is available via
              in-app Live Chat or {SUPPORT_EMAIL}. Refunds are not applicable because there are
              no charges. Not medical advice.
            </p>
          </div>
        </div>
      </main>

      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  );
};

export default Login;
