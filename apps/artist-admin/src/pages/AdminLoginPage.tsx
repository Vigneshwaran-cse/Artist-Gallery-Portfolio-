import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { forgotPasswordSchema, signInSchema } from '@atelier/shared-types';
import {
  AtelierLogo,
  FieldWrapper,
  StudioButton,
  StudioInput,
  StudioNotice,
} from '@atelier/shared-ui';
import { requestPasswordResetEmail } from '@atelier/supabase-client';
import { useAdminAuth } from '../context/AdminAuthContext';
import { adminSupabase, isAdminConfigured } from '../lib/supabase';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthorizedArtist, accessDeniedReason, signInArtist } = useAdminAuth();
  const [forgotMode, setForgotMode] = useState(false);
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
    <div className="min-h-screen bg-[#F7F1E8] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-[#F3EBDD] border border-[#704638]/25 p-7 sm:p-10 rounded-[2px] shadow-[0_24px_50px_-24px_rgba(58,40,31,0.28)] space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <AtelierLogo size="md" />
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#A85F48]">
            <ShieldCheck className="h-3.5 w-3.5" /> Private Artist Studio
          </div>
          <h1 className="font-serif text-3xl font-medium text-[#3A281F]">
            {forgotMode ? 'Studio Password Recovery' : 'Artist Sign In'}
          </h1>
          <p className="text-xs text-[#704638] leading-relaxed">
            Restricted to the authorized Atelier Noire Studio administrator account.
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
          </form>
        )}
      </div>
    </div>
  );
};
