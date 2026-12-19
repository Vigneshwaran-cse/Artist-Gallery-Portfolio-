import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import {
  signInSchema,
  signUpSchema,
  type ArtworkWithDetails,
} from '@atelier/shared-types';
import {
  AtelierLogo,
  EditorialModal,
  FieldWrapper,
  GoogleAuthButton,
  StudioButton,
  StudioInput,
  StudioNotice,
} from '@atelier/shared-ui';
import {
  signInWithEmailPassword,
  signInWithGoogleOAuth,
  signUpCustomerAccount,
} from '@atelier/supabase-client';
import { requireStudioClient } from '../lib/supabase';
import { useStudioAuth } from '../context/StudioAuthContext';
import { buildAuthCallbackUrl } from '../lib/authRedirects';

interface AuthGateDialogProps {
  open: boolean;
  onClose: () => void;
  artwork?: ArtworkWithDetails | null;
  purposeLabel?: string;
  onAuthenticated: () => void;
}

type GateTab = 'signin' | 'signup';

export const AuthGateDialog: React.FC<AuthGateDialogProps> = ({
  open,
  onClose,
  artwork,
  purposeLabel = 'submit an artwork acquisition request',
  onAuthenticated,
}) => {
  const { refreshAuth } = useStudioAuth();
  const [tab, setTab] = useState<GateTab>('signin');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [verificationSentTo, setVerificationSentTo] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setGoogleLoading(true);
    try {
      const client = requireStudioClient();
      const nextPath = artwork
        ? `/artwork/${encodeURIComponent(artwork.slug)}?intent=order`
        : '/commissions';
      await signInWithGoogleOAuth(client, buildAuthCallbackUrl(nextPath));
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to continue with Google right now.',
      );
      setGoogleLoading(false);
    }
  };

  const signInForm = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const signUpForm = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: { displayName: '', email: '', password: '', confirmPassword: '' },
  });

  const handleSignIn = signInForm.handleSubmit(async (values) => {
    setErrorMessage(null);
    try {
      const client = requireStudioClient();
      await signInWithEmailPassword(client, values.email, values.password);
      await refreshAuth();
      onAuthenticated();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to sign in right now.');
    }
  });

  const handleSignUp = signUpForm.handleSubmit(async (values) => {
    setErrorMessage(null);
    try {
      const client = requireStudioClient();
      const nextPath = artwork
        ? `/artwork/${encodeURIComponent(artwork.slug)}?intent=order`
        : '/commissions';

      const res = await signUpCustomerAccount(client, {
        email: values.email,
        password: values.password,
        displayName: values.displayName,
        emailRedirectTo: buildAuthCallbackUrl(nextPath),
      });

      if (res.session) {
        await refreshAuth();
        onAuthenticated();
      } else {
        setVerificationSentTo(values.email);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to create your account.');
    }
  });

  return (
    <EditorialModal
      open={open}
      onClose={onClose}
      subtitle="Collector Account Required"
      title={artwork ? `Enquire About "${artwork.title}"` : 'Sign In to Continue'}
      maxWidthClassName="max-w-lg"
    >
      <div className="space-y-5">
        <div className="flex justify-center pb-2">
          <AtelierLogo size="sm" />
        </div>

        <p className="text-sm text-[#704638] leading-relaxed text-center">
          Please sign in or create a collector account to {purposeLabel}. Your selection will be
          preserved automatically.
        </p>

        {verificationSentTo ? (
          <StudioNotice
            tone="success"
            title="Check your email to confirm"
            message={`We sent a confirmation link to ${verificationSentTo}. Once verified, sign in to continue your request.`}
            action={
              <StudioButton
                size="sm"
                variant="secondary"
                onClick={() => {
                  setVerificationSentTo(null);
                  setTab('signin');
                }}
              >
                Back to Sign In
              </StudioButton>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-2 border border-[#704638]/25 bg-[#F3EBDD] p-1 rounded-[2px]">
              <button
                type="button"
                onClick={() => {
                  setTab('signin');
                  setErrorMessage(null);
                }}
                className={`py-2 text-xs uppercase tracking-[0.12em] rounded-[2px] transition-colors ${
                  tab === 'signin'
                    ? 'bg-[#F7F1E8] text-[#3A281F] font-medium shadow-sm'
                    : 'text-[#704638]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('signup');
                  setErrorMessage(null);
                }}
                className={`py-2 text-xs uppercase tracking-[0.12em] rounded-[2px] transition-colors ${
                  tab === 'signup'
                    ? 'bg-[#F7F1E8] text-[#3A281F] font-medium shadow-sm'
                    : 'text-[#704638]'
                }`}
              >
                Create Account
              </button>
            </div>

            {errorMessage && <StudioNotice tone="error" message={errorMessage} />}

            <GoogleAuthButton
              label="Continue with Google"
              loading={googleLoading}
              onClick={() => void handleGoogleSignIn()}
            />

            <div className="relative flex items-center justify-center">
              <span className="h-px w-full bg-[#704638]/18" aria-hidden="true" />
              <span className="px-3 text-[10px] uppercase tracking-[0.16em] text-[#704638]/75 bg-[#F7F1E8] whitespace-nowrap">
                or with email
              </span>
              <span className="h-px w-full bg-[#704638]/18" aria-hidden="true" />
            </div>

            {tab === 'signin' ? (
              <form onSubmit={handleSignIn} className="space-y-4">
                <FieldWrapper
                  label="Email Address"
                  htmlFor="gate-signin-email"
                  error={signInForm.formState.errors.email?.message}
                  required
                >
                  <StudioInput
                    id="gate-signin-email"
                    type="email"
                    autoComplete="email"
                    {...signInForm.register('email')}
                  />
                </FieldWrapper>

                <FieldWrapper
                  label="Password"
                  htmlFor="gate-signin-password"
                  error={signInForm.formState.errors.password?.message}
                  required
                >
                  <StudioInput
                    id="gate-signin-password"
                    type="password"
                    autoComplete="current-password"
                    {...signInForm.register('password')}
                  />
                </FieldWrapper>

                <div className="flex items-center justify-between text-xs">
                  <Link
                    to="/forgot-password"
                    onClick={onClose}
                    className="text-[#A85F48] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                <StudioButton
                  type="submit"
                  className="w-full"
                  loading={signInForm.formState.isSubmitting}
                >
                  Sign In &amp; Continue
                </StudioButton>
              </form>
            ) : (
              <form onSubmit={handleSignUp} className="space-y-4">
                <FieldWrapper
                  label="Full Name"
                  htmlFor="gate-signup-name"
                  error={signUpForm.formState.errors.displayName?.message}
                  required
                >
                  <StudioInput
                    id="gate-signup-name"
                    type="text"
                    autoComplete="name"
                    {...signUpForm.register('displayName')}
                  />
                </FieldWrapper>

                <FieldWrapper
                  label="Email Address"
                  htmlFor="gate-signup-email"
                  error={signUpForm.formState.errors.email?.message}
                  required
                >
                  <StudioInput
                    id="gate-signup-email"
                    type="email"
                    autoComplete="email"
                    {...signUpForm.register('email')}
                  />
                </FieldWrapper>

                <FieldWrapper
                  label="Password"
                  htmlFor="gate-signup-password"
                  error={signUpForm.formState.errors.password?.message}
                  required
                >
                  <StudioInput
                    id="gate-signup-password"
                    type="password"
                    autoComplete="new-password"
                    {...signUpForm.register('password')}
                  />
                </FieldWrapper>

                <FieldWrapper
                  label="Confirm Password"
                  htmlFor="gate-signup-confirm"
                  error={signUpForm.formState.errors.confirmPassword?.message}
                  required
                >
                  <StudioInput
                    id="gate-signup-confirm"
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
                  Create Account &amp; Continue
                </StudioButton>
              </form>
            )}
          </>
        )}
      </div>
    </EditorialModal>
  );
};
