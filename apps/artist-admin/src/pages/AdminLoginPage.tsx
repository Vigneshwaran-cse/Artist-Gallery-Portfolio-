import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { forgotPasswordSchema, signInSchema } from '@atelier/shared-types';
import {
  AtelierLogo,
  FieldWrapper,
  GoogleAuthButton,
  StudioButton,
  StudioInput,
  StudioNotice,
} from '@atelier/shared-ui';
import { requestPasswordResetEmail } from '@atelier/supabase-client';
import { useAdminAuth } from '../context/AdminAuthContext';
import { adminSupabase, isAdminConfigured } from '../lib/supabase';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthorizedArtist, accessDeniedReason, signInArtist, signInArtistWithGoogle } =
    useAdminAuth();
  const [forgotMode, setForgotMode] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'success'; message: string } | null>(
    null,
  );

  useEffect(() => {
    if (isAuthorizedArtist) {
      navigate('/', { replace: true });
    }
  }, [isAuthorizedArtist, navigate]);

  const loginForm = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const forgotForm = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onLogin = loginForm.handleSubmit(async (values) => {
    setFeedback(null);
    try {
      await signInArtist(values.email, values.password);
      navigate('/', { replace: true });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to sign in to Artist Studio.',
      });
    }
  });

  const onForgot = forgotForm.handleSubmit(async (values) => {
    setFeedback(null);
    if (!adminSupabase) {
      setFeedback({ tone: 'error', message: 'Studio environment is not configured.' });
      return;
    }
    try {
      const redirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/login` : '';
      await requestPasswordResetEmail(adminSupabase, values.email, redirectTo);
      setFeedback({
        tone: 'success',
        message: `Password recovery link sent to ${values.email} if the account exists.`,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to send reset email.',
      });
    }
  });

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-8 overflow-hidden bg-[#EFE1D0]">
      {/* Architectural sunlit plaster + arch backdrop matching Customer Storefront */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-no-repeat bg-[72%_bottom] lg:bg-[76%_bottom]"
          style={{ backgroundImage: "url('/images/atelier-arch-background.webp')" }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_78%_at_30%_50%,rgba(247,236,222,0.72)_0%,rgba(239,225,208,0.28)_64%,rgba(239,225,208,0.18)_100%)]" />
        {/* Delicate static top-right sunlit botanical accent silhouette */}
        <svg
          viewBox="0 0 280 280"
          className="hidden sm:block absolute top-0 right-0 w-56 lg:w-72 opacity-80"
        >
          <path
            d="M242 -6 C230 56 206 112 186 168"
            fill="none"
            stroke="#4C6425"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <ellipse cx="212" cy="48" rx="14" ry="26" transform="rotate(-24 212 48)" fill="#6C8C34" fillOpacity="0.82" />
          <ellipse cx="235" cy="94" rx="13" ry="24" transform="rotate(28 235 94)" fill="#527024" fillOpacity="0.78" />
          <ellipse cx="195" cy="118" rx="12" ry="22" transform="rotate(-38 195 118)" fill="#85A740" fillOpacity="0.78" />
          <ellipse cx="204" cy="162" rx="10" ry="18" transform="rotate(14 204 162)" fill="#779837" fillOpacity="0.76" />
        </svg>
      </div>

      <div className="relative z-10 w-full max-w-md studio-glass-strong p-7 sm:p-10 rounded-2xl space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <AtelierLogo variant="blend" size="md" />
          </div>
          <div className="inline-flex items-center gap-2 text-[12px] uppercase tracking-[0.2em] text-[#9A4F38] font-semibold">
            <ShieldCheck className="h-3.5 w-3.5" /> Private Artist Studio
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#2B1C14] leading-tight">
            {forgotMode ? 'Studio Password Recovery' : 'Artist Sign In'}
          </h1>
          <p className="text-xs sm:text-sm font-normal text-[#54362B] leading-relaxed">
            Restricted strictly to the two designated Atelier Noire Studio administrator accounts.
          </p>
        </div>

        {!isAdminConfigured && (
          <StudioNotice
            tone="error"
            title="Configuration Required"
            message="Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect the Artist Studio."
          />
        )}

        {accessDeniedReason && <StudioNotice tone="error" message={accessDeniedReason} />}
        {feedback && <StudioNotice tone={feedback.tone} message={feedback.message} />}

        {forgotMode ? (
          <form onSubmit={onForgot} className="space-y-4">
            <FieldWrapper
              label="Artist Email"
              htmlFor="admin-forgot-email"
              error={forgotForm.formState.errors.email?.message}
              required
            >
              <StudioInput
                id="admin-forgot-email"
                type="email"
                autoComplete="email"
                {...forgotForm.register('email')}
              />
            </FieldWrapper>
            <StudioButton
              type="submit"
              className="w-full"
              loading={forgotForm.formState.isSubmitting}
            >
              Send Recovery Email
            </StudioButton>
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setFeedback(null);
              }}
              className="w-full text-xs uppercase tracking-[0.12em] text-[#704638] hover:text-[#3A281F] py-2"
            >
              Return to Sign In
            </button>
          </form>
        ) : (
          <form onSubmit={onLogin} className="space-y-4">
            <FieldWrapper
              label="Studio Email"
              htmlFor="admin-login-email"
              error={loginForm.formState.errors.email?.message}
              required
            >
              <StudioInput
                id="admin-login-email"
                type="email"
                autoComplete="email"
                {...loginForm.register('email')}
              />
            </FieldWrapper>

            <FieldWrapper
              label="Password"
              htmlFor="admin-login-password"
              error={loginForm.formState.errors.password?.message}
              required
            >
              <StudioInput
                id="admin-login-password"
                type="password"
                autoComplete="current-password"
                {...loginForm.register('password')}
              />
            </FieldWrapper>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setForgotMode(true);
                  setFeedback(null);
                }}
                className="text-xs text-[#A85F48] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <StudioButton
              type="submit"
              className="w-full"
              disabled={!isAdminConfigured}
              loading={loginForm.formState.isSubmitting}
            >
              Enter Artist Studio
            </StudioButton>

            <div className="relative flex items-center justify-center py-0.5">
              <span className="h-px w-full bg-[#704638]/18" aria-hidden="true" />
              <span className="px-3 text-[10px] uppercase tracking-[0.16em] text-[#704638]/75 whitespace-nowrap">
                or
              </span>
              <span className="h-px w-full bg-[#704638]/18" aria-hidden="true" />
            </div>

            <GoogleAuthButton
              label="Continue with Google"
              disabled={!isAdminConfigured}
              loading={googleLoading}
              onClick={() => {
                setFeedback(null);
                setGoogleLoading(true);
                void signInArtistWithGoogle().catch((err) => {
                  setFeedback({
                    tone: 'error',
                    message:
                      err instanceof Error
                        ? err.message
                        : 'Unable to continue with Google.',
                  });
                  setGoogleLoading(false);
                });
              }}
            />
          </form>
        )}
      </div>
    </div>
  );
};
