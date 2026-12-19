import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from '@atelier/shared-types';
import {
  AtelierLogo,
  FieldWrapper,
  GoogleAuthButton,
  StudioButton,
  StudioInput,
  StudioNotice,
} from '@atelier/shared-ui';
import {
  requestPasswordResetEmail,
  signInWithEmailPassword,
  signInWithGoogleOAuth,
  signUpCustomerAccount,
  updateAccountPassword,
} from '@atelier/supabase-client';
import { useStudioAuth } from '../context/StudioAuthContext';
import { requireStudioClient } from '../lib/supabase';
import { buildAuthCallbackUrl, normalizeInternalPath } from '../lib/authRedirects';

type AuthMode = 'signin' | 'signup' | 'forgot' | 'reset';

export const AuthPage: React.FC<{ initialMode?: AuthMode }> = ({
  initialMode = 'signin',
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, refreshAuth } = useStudioAuth();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'success'; message: string } | null>(
    null,
  );

  const searchParams = new URLSearchParams(location.search);
  const redirectTarget = normalizeInternalPath(searchParams.get('redirect') || '/account');

  useEffect(() => {
    setMode(initialMode);
    setFeedback(null);
  }, [initialMode]);

  useEffect(() => {
    if (isAuthenticated && mode !== 'reset') {
      navigate(redirectTarget, { replace: true });
    }
  }, [isAuthenticated, mode, navigate, redirectTarget]);

  const signInForm = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const signUpForm = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: { displayName: '', email: '', password: '', confirmPassword: '' },
  });

  const forgotForm = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const resetForm = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const handleSignIn = signInForm.handleSubmit(async (values) => {
    setFeedback(null);
    try {
      const client = requireStudioClient();
      await signInWithEmailPassword(client, values.email, values.password);
      await refreshAuth();
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to sign in.',
      });
    }
  });

  const handleSignUp = signUpForm.handleSubmit(async (values) => {
    setFeedback(null);
    try {
      const client = requireStudioClient();
      const res = await signUpCustomerAccount(client, {
        email: values.email,
        password: values.password,
        displayName: values.displayName,
        emailRedirectTo: buildAuthCallbackUrl(redirectTarget),
      });

      if (res.session) {
        await refreshAuth();
        navigate(redirectTarget, { replace: true });
      } else {
        setFeedback({
          tone: 'success',
          message: `Verification instructions have been sent to ${values.email}. Please confirm your email, then sign in.`,
        });
      }
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to create your account.',
      });
    }
  });

  const handleGoogleSignIn = async () => {
    setFeedback(null);
    setGoogleLoading(true);
    try {
      const client = requireStudioClient();
      await signInWithGoogleOAuth(client, buildAuthCallbackUrl(redirectTarget));
    } catch (err) {
      setFeedback({
        tone: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to continue with Google right now.',
      });
      setGoogleLoading(false);
    }
  };

  const handleForgot = forgotForm.handleSubmit(async (values) => {
    setFeedback(null);
    try {
      const client = requireStudioClient();
      const redirectTo = buildAuthCallbackUrl('/reset-password');
      await requestPasswordResetEmail(client, values.email, redirectTo);
      setFeedback({
        tone: 'success',
        message: `If an account exists for ${values.email}, a password reset link has been sent.`,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to send reset email.',
      });
    }
  });

  const handleReset = resetForm.handleSubmit(async (values) => {
    setFeedback(null);
    try {
      const client = requireStudioClient();
      await updateAccountPassword(client, values.password);
      setFeedback({
        tone: 'success',
        message: 'Your password has been updated. Redirecting to your account...',
      });
      window.setTimeout(() => navigate('/account', { replace: true }), 1200);
    } catch (err) {
      setFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to update password.',
      });
    }
  });

  return (
    <div className="bg-[#F7F1E8] py-12 sm:py-20">
      <div className="studio-container">
        <div className="max-w-md mx-auto bg-[#F3EBDD]/80 border border-[#704638]/22 p-6 sm:p-10 rounded-[2px] shadow-[0_18px_40px_-22px_rgba(58,40,31,0.2)] space-y-6">
          <div className="text-center space-y-3">
            <div className="flex justify-center">
              <AtelierLogo size="md" />
            </div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#A85F48]">
              Collector Access
            </p>
            <h1 className="font-serif text-3xl font-medium text-[#3A281F]">
              {mode === 'signin'
                ? 'Sign In'
                : mode === 'signup'
                  ? 'Create Collector Account'
                  : mode === 'forgot'
                    ? 'Recover Password'
                    : 'Choose New Password'}
            </h1>
          </div>

          {(mode === 'signin' || mode === 'signup') && (
            <div className="grid grid-cols-2 border border-[#704638]/25 bg-[#F7F1E8] p-1 rounded-[2px]">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setFeedback(null);
                }}
                className={`py-2 text-xs uppercase tracking-[0.12em] rounded-[2px] transition-colors ${
                  mode === 'signin'
                    ? 'bg-[#3A281F] text-[#F7F1E8]'
                    : 'text-[#704638]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setFeedback(null);
                }}
                className={`py-2 text-xs uppercase tracking-[0.12em] rounded-[2px] transition-colors ${
                  mode === 'signup'
                    ? 'bg-[#3A281F] text-[#F7F1E8]'
                    : 'text-[#704638]'
                }`}
              >
                Register
              </button>
            </div>
          )}

          {feedback && <StudioNotice tone={feedback.tone} message={feedback.message} />}

          {(mode === 'signin' || mode === 'signup') && (
            <div className="space-y-4">
              <GoogleAuthButton
                label="Continue with Google"
                loading={googleLoading}
                onClick={() => void handleGoogleSignIn()}
              />
              <div className="relative flex items-center justify-center">
                <span className="h-px w-full bg-[#704638]/18" aria-hidden="true" />
                <span className="px-3 text-[10px] uppercase tracking-[0.16em] text-[#704638]/75 bg-[#F5EDE1] whitespace-nowrap">
                  or with email
                </span>
                <span className="h-px w-full bg-[#704638]/18" aria-hidden="true" />
              </div>
            </div>
          )}

          {mode === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <FieldWrapper
                label="Email Address"
                htmlFor="auth-signin-email"
                error={signInForm.formState.errors.email?.message}
                required
              >
                <StudioInput
                  id="auth-signin-email"
                  type="email"
                  autoComplete="email"
                  {...signInForm.register('email')}
                />
              </FieldWrapper>

              <FieldWrapper
                label="Password"
                htmlFor="auth-signin-password"
                error={signInForm.formState.errors.password?.message}
                required
              >
                <StudioInput
                  id="auth-signin-password"
                  type="password"
                  autoComplete="current-password"
                  {...signInForm.register('password')}
                />
              </FieldWrapper>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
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
                loading={signInForm.formState.isSubmitting}
              >
                Sign In
              </StudioButton>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <FieldWrapper
                label="Full Name"
                htmlFor="auth-signup-name"
                error={signUpForm.formState.errors.displayName?.message}
                required
              >
                <StudioInput
                  id="auth-signup-name"
                  type="text"
                  autoComplete="name"
                  {...signUpForm.register('displayName')}
                />
              </FieldWrapper>

              <FieldWrapper
                label="Email Address"
                htmlFor="auth-signup-email"
                error={signUpForm.formState.errors.email?.message}
                required
              >
                <StudioInput
                  id="auth-signup-email"
                  type="email"
                  autoComplete="email"
                  {...signUpForm.register('email')}
                />
              </FieldWrapper>

              <FieldWrapper
                label="Password"
                htmlFor="auth-signup-password"
                error={signUpForm.formState.errors.password?.message}
                required
              >
                <StudioInput
                  id="auth-signup-password"
                  type="password"
                  autoComplete="new-password"
                  {...signUpForm.register('password')}
                />
              </FieldWrapper>

              <FieldWrapper
                label="Confirm Password"
                htmlFor="auth-signup-confirm"
                error={signUpForm.formState.errors.confirmPassword?.message}
                required
              >
                <StudioInput
                  id="auth-signup-confirm"
                  type="password"
                  autoComplete="new-password"
                  {...signUpForm.register('confirmPassword')}
                />
              </FieldWrapper>

              <StudioButton
                type="submit"
                className="w-full"
                loading={signUpForm.formState.isSubmitting}
              >
                Create Collector Account
              </StudioButton>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4">
              <p className="text-xs text-[#704638] leading-relaxed">
                Enter the email address associated with your collector account and we will send
                password reset instructions.
              </p>
              <FieldWrapper
                label="Email Address"
                htmlFor="auth-forgot-email"
                error={forgotForm.formState.errors.email?.message}
                required
              >
                <StudioInput
                  id="auth-forgot-email"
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
                Send Reset Link
              </StudioButton>
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setFeedback(null);
                }}
                className="w-full text-xs uppercase tracking-[0.12em] text-[#704638] hover:text-[#3A281F] py-2"
              >
                Back to Sign In
              </button>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleReset} className="space-y-4">
              <FieldWrapper
                label="New Password"
                htmlFor="auth-reset-password"
                error={resetForm.formState.errors.password?.message}
                required
              >
                <StudioInput
                  id="auth-reset-password"
                  type="password"
                  autoComplete="new-password"
                  {...resetForm.register('password')}
                />
              </FieldWrapper>
              <FieldWrapper
                label="Confirm New Password"
                htmlFor="auth-reset-confirm"
                error={resetForm.formState.errors.confirmPassword?.message}
                required
              >
                <StudioInput
                  id="auth-reset-confirm"
                  type="password"
                  autoComplete="new-password"
                  {...resetForm.register('confirmPassword')}
                />
              </FieldWrapper>
              <StudioButton
                type="submit"
                className="w-full"
                loading={resetForm.formState.isSubmitting}
              >
                Update Password
              </StudioButton>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
