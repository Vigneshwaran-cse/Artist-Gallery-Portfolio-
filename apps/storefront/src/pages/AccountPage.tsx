import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import {
  ARTWORK_TYPE_LABELS,
  formatArtworkPrice,
  formatStudioDate,
  profileUpdateSchema,
} from '@atelier/shared-types';
import {
  BotanicalDivider,
  EditorialEmptyState,
  FieldWrapper,
  RequestStatusBadge,
  StudioButton,
  StudioInput,
  StudioNotice,
  StudioSpinner,
} from '@atelier/shared-ui';
import { getPrivateReferenceSignedUrl, updateMyProfile } from '@atelier/supabase-client';
import { useStudioAuth } from '../context/StudioAuthContext';
import {
  useMyCommissionRequests,
  useMyOrderRequests,
  useStudioCopy,
} from '../hooks/useStudioQueries';
import { requireStudioClient, studioSupabase } from '../lib/supabase';

const PrivateReferenceThumbnail: React.FC<{ path: string; index: number }> = ({
  path,
  index,
}) => {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!studioSupabase) return;
    void getPrivateReferenceSignedUrl(studioSupabase, path, 600)
      .then((url) => {
        if (active) setSignedUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [path]);

  if (!signedUrl) {
    return (
      <div className="h-14 w-14 border border-[#704638]/20 bg-[#F7F1E8] rounded-[2px] flex items-center justify-center text-[10px] text-[#704638]">
        Ref {index + 1}
      </div>
    );
  }

  return (
    <a href={signedUrl} target="_blank" rel="noreferrer">
      <img
        src={signedUrl}
        alt={`Commission reference ${index + 1}`}
        className="h-14 w-14 object-contain bg-white border border-[#704638]/25 p-0.5 rounded-[2px]"
      />
    </a>
  );
};

export const AccountPage: React.FC = () => {
  const { isAuthenticated, isLoading, profile, email, refreshAuth, signOut } =
    useStudioAuth();
  const { data: studioCopy } = useStudioCopy();
  const { data: orders = [], isLoading: ordersLoading } = useMyOrderRequests();
  const { data: commissions = [], isLoading: commissionsLoading } =
    useMyCommissionRequests();

  const [profileNotice, setProfileNotice] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const profileForm = useForm({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      displayName: profile?.display_name ?? '',
    },
  });

  useEffect(() => {
    profileForm.reset({ displayName: profile?.display_name ?? '' });
  }, [profile?.display_name, profileForm]);

  if (isLoading) {
    return (
      <div className="studio-container py-20">
        <StudioSpinner label="Loading collector account" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth?redirect=/account" replace />;
  }

  const currency = studioCopy?.currency ?? 'INR';

  const onProfileSubmit = profileForm.handleSubmit(async (values) => {
    setProfileNotice(null);
    try {
      const client = requireStudioClient();
      await updateMyProfile(client, values.displayName);
      await refreshAuth();
      setProfileNotice({ tone: 'success', message: 'Profile name updated.' });
    } catch (err) {
      setProfileNotice({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to update profile.',
      });
    }
  });

  return (
    <div className="bg-[#F7F1E8] py-12 sm:py-16">
      <div className="studio-container space-y-12">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#704638]/18 pb-6">
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A85F48]">
              Collector Account
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#3A281F]">
              Your Collection of Requests
            </h1>
            <div className="flex items-center gap-2.5">
              {profile?.avatar_url && (
                <img
                  src={profile.avatar_url}
                  alt={profile.display_name ?? email ?? 'Collector avatar'}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded-full object-cover border border-[#704638]/25"
                />
              )}
              <p className="text-sm text-[#704638]">
                {profile?.display_name ? `${profile.display_name} · ${email}` : email}
              </p>
            </div>
          </div>

          <StudioButton variant="secondary" size="sm" onClick={() => void signOut()}>
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </StudioButton>
        </header>

        {/* Profile Settings */}
        <section className="max-w-xl bg-[#F3EBDD]/70 border border-[#704638]/20 p-6 rounded-[2px] space-y-4">
          <h2 className="font-serif text-2xl text-[#3A281F]">Profile Details</h2>
          {profileNotice && (
            <StudioNotice tone={profileNotice.tone} message={profileNotice.message} />
          )}
          <form onSubmit={onProfileSubmit} className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="flex-1">
              <FieldWrapper
                label="Display Name"
                htmlFor="account-display-name"
                error={profileForm.formState.errors.displayName?.message}
                required
              >
                <StudioInput
                  id="account-display-name"
                  type="text"
                  {...profileForm.register('displayName')}
                />
              </FieldWrapper>
            </div>
            <StudioButton type="submit" loading={profileForm.formState.isSubmitting}>
              Save Profile
            </StudioButton>
          </form>
        </section>

        {/* My Order Requests */}
        <section className="space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-3xl text-[#3A281F]">My Order Requests</h2>
            <Link
              to="/gallery"
              className="text-xs uppercase tracking-[0.12em] text-[#A85F48] hover:underline"
            >
              Explore Gallery
            </Link>
          </div>

          {ordersLoading ? (
            <StudioSpinner label="Loading order requests" />
          ) : orders.length === 0 ? (
            <EditorialEmptyState
              title="No Order Requests Yet"
              description="When you enquire about acquiring an available painting, your request and its studio confirmation status appear here."
              action={
                <Link
                  to="/gallery"
                  className="inline-flex items-center px-6 py-2.5 bg-[#A85F48] text-[#F7F1E8] text-xs uppercase tracking-[0.14em] rounded-[2px]"
                >
                  Browse the Gallery
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {orders.map((order) => (
                <article
                  key={order.id}
                  className="bg-[#F3EBDD]/70 border border-[#704638]/20 p-5 rounded-[2px] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.14em] text-[#704638]">
                        Submitted {formatStudioDate(order.created_at)}
                      </p>
                      <h3 className="font-serif text-2xl text-[#3A281F]">
                        {order.artwork_title_snapshot}
                      </h3>
                    </div>
                    <RequestStatusBadge status={order.status} kind="order" />
                  </div>

                  <div className="text-xs text-[#704638] space-y-1">
                    <p>
                      Format:{' '}
                      <span className="text-[#3A281F] capitalize">
                        {order.requested_delivery_type}
                      </span>
                    </p>
                    {order.shipping_city_country && (
                      <p>
                        Destination:{' '}
                        <span className="text-[#3A281F]">{order.shipping_city_country}</span>
                      </p>
                    )}
                    {order.customer_note && (
                      <p className="pt-1 text-[#3A281F]/90 italic">“{order.customer_note}”</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <BotanicalDivider />

        {/* My Commission Requests */}
        <section className="space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-serif text-3xl text-[#3A281F]">My Commission Requests</h2>
            <Link
              to="/commissions"
              className="text-xs uppercase tracking-[0.12em] text-[#A85F48] hover:underline"
            >
              Request New Commission
            </Link>
          </div>

          {commissionsLoading ? (
            <StudioSpinner label="Loading commissions" />
          ) : commissions.length === 0 ? (
            <EditorialEmptyState
              title="No Custom Commissions Yet"
              description="Share an idea, favourite photograph, or personal concept for a custom drawing or painting and track studio quotations here."
              action={
                <Link
                  to="/commissions"
                  className="inline-flex items-center px-6 py-2.5 bg-[#A85F48] text-[#F7F1E8] text-xs uppercase tracking-[0.14em] rounded-[2px]"
                >
                  Request a Commission
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {commissions.map((comm) => (
                <article
                  key={comm.id}
                  className="bg-[#F3EBDD]/70 border border-[#704638]/20 p-5 rounded-[2px] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.14em] text-[#704638]">
                        Submitted {formatStudioDate(comm.created_at)}
                      </p>
                      <h3 className="font-serif text-2xl text-[#3A281F]">
                        {comm.medium} — {comm.preferred_size}
                      </h3>
                    </div>
                    <RequestStatusBadge status={comm.status} kind="commission" />
                  </div>

                  <p className="text-xs text-[#704638]">
                    {ARTWORK_TYPE_LABELS[comm.artwork_type]}
                    {comm.quotation !== null && (
                      <span className="ml-3 font-medium text-[#A85F48]">
                        Studio Quotation: {formatArtworkPrice(comm.quotation, false, currency)}
                      </span>
                    )}
                  </p>

                  <p className="text-sm text-[#3A281F]/90 leading-relaxed">
                    {comm.description}
                  </p>

                  {comm.reference_image_paths.length > 0 && (
                    <div className="pt-2">
                      <p className="text-[11px] uppercase tracking-[0.12em] text-[#704638] mb-2">
                        Attached References
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {comm.reference_image_paths.map((path, idx) => (
                          <PrivateReferenceThumbnail key={path} path={path} index={idx} />
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
