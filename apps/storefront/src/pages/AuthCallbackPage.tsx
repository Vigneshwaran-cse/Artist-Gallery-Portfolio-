import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AtelierLogo } from '@atelier/shared-ui';
import { ensureUserProfileFromSession } from '@atelier/supabase-client';
import { useStudioAuth } from '../context/StudioAuthContext';
import { requireStudioClient } from '../lib/supabase';
import { normalizeInternalPath } from '../lib/authRedirects';

type CallbackState = 'loading' | 'success' | 'error';

function formatCallbackErrorMessage(rawMessage: string, errorCode: string | null): string {
  const combined = `${errorCode ?? ''} ${rawMessage}`.toLowerCase();
  if (combined.includes('access_denied')) {
    return 'Google sign-in was cancelled before completion. You can try again anytime or sign in with your email and password.';
  }
  if (combined.includes('identity_already_exists')) {
    return 'This Google account is already linked to another studio collector account. Please sign in with that account instead.';
  }
  if (/expired|invalid|used|missing|otp|token/i.test(combined)) {
    return 'This sign-in link is invalid, expired, or has already been used. Please return to Sign In and try again.';
  }
  return 'We could not complete your sign-in just now. Please return to Sign In and try again.';
}

export const AuthCallbackPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { refreshAuth } = useStudioAuth();
  const [state, setState] = useState<CallbackState>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const handled = useRef(false);
  const mountedRef = useRef(true);
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const search = typeof window !== 'undefined' ? window.location.search : location.search;
    const hash = typeof window !== 'undefined' ? window.location.hash : location.hash;
    const searchParams = new URLSearchParams(search);
    const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
    const code = searchParams.get('code');
    const nextPath = normalizeInternalPath(searchParams.get('next'));
    const providerError =
      searchParams.get('error_description') ||
      searchParams.get('error') ||
      hashParams.get('error_description') ||
      hashParams.get('error');
    const providerErrorCode =
      searchParams.get('error_code') ||
      hashParams.get('error_code') ||
      searchParams.get('error') ||
      hashParams.get('error');

    const waitForSession = async (client: ReturnType<typeof requireStudioClient>) => {
      type AuthSession = NonNullable<
        Awaited<ReturnType<typeof client.auth.getSession>>['data']['session']
      >;

      const {
        data: { session: immediate },
        error: initialError,
      } = await client.auth.getSession();
      if (initialError) throw initialError;
      if (immediate) return immediate;

      if (code) {
        const { data: exchanged, error: exchangeError } =
          await client.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          const {
            data: { session: afterRace },
          } = await client.auth.getSession();
          if (afterRace) return afterRace;
          throw exchangeError;
        }
        if (exchanged.session) return exchanged.session;
      }

      return await new Promise<AuthSession>((resolve, reject) => {
        const timer = window.setTimeout(() => {
          subscription.unsubscribe();
          reject(new Error('This sign-in session is missing or has expired.'));
        }, 8000);

        const {
          data: { subscription },
        } = client.auth.onAuthStateChange((_event, nextSession) => {
          if (nextSession) {
            window.clearTimeout(timer);
            subscription.unsubscribe();
            resolve(nextSession);
          }
        });
      });
    };

    const completeVerification = async () => {
      try {
        const client = requireStudioClient();
        if (providerError) {
          throw new Error(providerError);
        }

        const session = await waitForSession(client);
        await ensureUserProfileFromSession(client, session.user);
        await refreshAuth();

        if (typeof window !== 'undefined' && (window.location.search || window.location.hash)) {
          const cleanUrl =
            nextPath && nextPath !== '/'
              ? `${window.location.pathname}?next=${encodeURIComponent(nextPath)}`
              : window.location.pathname;
          window.history.replaceState({}, document.title, cleanUrl);
        }

        if (!mountedRef.current) return;
        setState('success');
        redirectTimerRef.current = window.setTimeout(() => {
          if (mountedRef.current) navigate(nextPath, { replace: true });
        }, 900);
      } catch (error) {
        if (!mountedRef.current) return;
        const msg = error instanceof Error ? error.message : '';
        setErrorMessage(formatCallbackErrorMessage(msg, providerErrorCode));
        setState('error');
      }
    };

    void completeVerification();
  }, [location.hash, location.search, navigate, refreshAuth]);

  return (
    <main className="min-h-[70vh] bg-[#F7F1E8] text-[#3A281F] flex items-center justify-center px-5 py-16">
      <section className="w-full max-w-lg border border-[#704638]/20 bg-[#FBF8F2]/90 px-7 py-10 text-center shadow-[0_18px_55px_rgba(58,40,31,0.08)] sm:px-12">
        <div className="mb-7 flex justify-center"><AtelierLogo size="sm" /></div>
        {state === 'loading' && (
          <>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#8C634F]">Atelier Noire Studio</p>
            <h1 className="mt-3 font-serif text-3xl">Completing Sign In</h1>
            <p className="mt-3 text-sm leading-6 text-[#704638]">Please wait while we prepare your collector account.</p>
          </>
        )}
        {state === 'success' && (
          <>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#8C634F]">Account Ready</p>
            <h1 className="mt-3 font-serif text-3xl">Welcome to the gallery</h1>
            <p className="mt-3 text-sm leading-6 text-[#704638]">Your collector account is signed in. Taking you back to the gallery.</p>
          </>
        )}
        {state === 'error' && (
          <>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A85F48]">Sign-in interrupted</p>
            <h1 className="mt-3 font-serif text-3xl">We couldn’t complete sign-in</h1>
            <p role="alert" className="mt-3 text-sm leading-6 text-[#704638]">{errorMessage}</p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/signin"
                className="inline-flex min-h-10 items-center justify-center border border-[#A85F48] bg-[#A85F48] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#F7F1E8] transition-colors hover:border-[#704638] hover:bg-[#704638]"
              >
                Return to sign in
              </Link>
              <Link to="/" className="inline-flex items-center justify-center px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-[#704638]">Back to gallery</Link>
            </div>
          </>
        )}
      </section>
    </main>
  );
};
