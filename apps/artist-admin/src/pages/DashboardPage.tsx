import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, PlusCircle } from 'lucide-react';
import { formatStudioDate } from '@atelier/shared-types';
import { RequestStatusBadge, StudioNotice, StudioSpinner } from '@atelier/shared-ui';
import {
  useAllArtworksAdmin,
  useAllCommissionRequestsAdmin,
  useAllEnquiriesAdmin,
  useAllOrderRequestsAdmin,
} from '../hooks/useAdminQueries';
import { getArtworkImageSrc } from '../lib/supabase';

export const DashboardPage: React.FC = () => {
  const {
    data: artworks = [],
    isLoading: artworksLoading,
    error: artworksError,
  } = useAllArtworksAdmin();
  const {
    data: orders = [],
    isLoading: ordersLoading,
    error: ordersError,
  } = useAllOrderRequestsAdmin();
  const {
    data: commissions = [],
    isLoading: commissionsLoading,
    error: commissionsError,
  } = useAllCommissionRequestsAdmin();
  const {
    data: enquiries = [],
    isLoading: enquiriesLoading,
    error: enquiriesError,
  } = useAllEnquiriesAdmin();

  const loadErrors = [artworksError, ordersError, commissionsError, enquiriesError]
    .filter(Boolean)
    .map((err) => (err instanceof Error ? err.message : 'Unable to load studio records.'));

  const isLoading =
    artworksLoading || ordersLoading || commissionsLoading || enquiriesLoading;

  const publishedCount = artworks.filter((a) => a.is_published).length;
  const draftCount = artworks.filter((a) => !a.is_published).length;
  const incompleteDrafts = artworks.filter(
    (a) =>
      !a.is_published &&
      (!a.metadata_complete ||
        a.availability === 'needs_confirmation' ||
        a.artwork_type === 'needs_artist_confirmation'),
  ).length;
  const availableCount = artworks.filter(
    (a) => a.is_published && a.availability === 'available',
  ).length;
  const soldCount = artworks.filter((a) => a.availability === 'sold').length;
  const newOrderCount = orders.filter((o) => o.status === 'New').length;
  const pendingCommissionCount = commissions.filter((c) =>
    ['New', 'Reviewing', 'Quoted'].includes(c.status),
  ).length;

  const stats = [
    { label: 'Published Artworks', value: publishedCount, to: '/artworks' },
    { label: 'Studio Drafts', value: draftCount, to: '/artworks?filter=draft' },
    { label: 'Available Works', value: availableCount, to: '/artworks' },
    { label: 'Collected / Sold', value: soldCount, to: '/artworks' },
    { label: 'New Order Requests', value: newOrderCount, to: '/orders' },
    { label: 'Pending Commissions', value: pendingCommissionCount, to: '/commissions' },
  ];

  const recentActivity = [
    ...orders.slice(0, 4).map((o) => ({
      id: `order-${o.id}`,
      type: 'Order Request',
      title: `${o.customer_name_snapshot} requested "${o.artwork_title_snapshot}"`,
      status: o.status,
      kind: 'order' as const,
      date: o.created_at,
      to: '/orders',
    })),
    ...commissions.slice(0, 4).map((c) => ({
      id: `comm-${c.id}`,
      type: 'Commission',
      title: `${c.customer?.display_name || c.customer?.email || 'Collector'} · ${c.medium} (${c.preferred_size})`,
      status: c.status,
      kind: 'commission' as const,
      date: c.created_at,
      to: '/commissions',
    })),
    ...enquiries.slice(0, 3).map((e) => ({
      id: `enq-${e.id}`,
      type: 'Enquiry',
      title: `${e.customer_name} — ${e.subject}`,
      status: e.status,
      kind: 'enquiry' as const,
      date: e.created_at,
      to: '/enquiries',
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 7);

  if (isLoading) {
    return <StudioSpinner label="Loading studio overview" />;
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#704638]/18 pb-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <p className="text-[12px] uppercase tracking-[0.2em] text-[#9A4F38] font-semibold">
              Atelier Noire Studio
            </p>
            <span className="h-[1.5px] w-8 bg-[#A85F48]/50" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#2B1C14]">
            Studio Overview
          </h1>
        </div>

        <Link
          to="/artworks/new"
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#A85F48] text-[#F7F1E8] hover:bg-[#704638] text-xs uppercase tracking-[0.14em] rounded-full shadow-[0_10px_22px_-8px_rgba(168,95,72,0.55)] transition-colors"
        >
          <PlusCircle className="h-4 w-4" /> Upload New Painting
        </Link>
      </header>

      {loadErrors.length > 0 && (
        <StudioNotice
          tone="error"
          title="Unable to load some studio records"
          message={loadErrors.join(' ')}
        />
      )}

      {incompleteDrafts > 0 && (
        <div className="studio-glass px-5 py-4 rounded-xl border-l-4 border-l-[#A85F48] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[#3A281F]">
              {incompleteDrafts} imported {incompleteDrafts === 1 ? 'artwork awaits' : 'artworks await'} metadata &amp; publication
            </p>
            <p className="text-xs text-[#704638]">
              Add titles, categories, mediums, and pricing in Artworks before publishing them to the gallery.
            </p>
          </div>
          <Link
            to="/artworks?filter=draft"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.12em] text-[#A85F48] font-medium hover:underline shrink-0"
          >
            Review Drafts <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {stats.map((item) => (
          <Link
            key={item.label}
            to={item.to}
            className="studio-glass p-4 sm:p-5 rounded-xl hover:border-[#A85F48]/45 hover:-translate-y-0.5 transition-all space-y-2"
          >
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#704638] font-medium">
              {item.label}
            </p>
            <p className="font-serif text-3xl sm:text-4xl font-semibold text-[#2B1C14]">
              {item.value}
            </p>
          </Link>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Recent Activity */}
        <section className="lg:col-span-7 studio-glass-strong p-5 sm:p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-semibold text-[#2B1C14]">Recent Activity</h2>
          </div>

          {recentActivity.length === 0 ? (
            <p className="text-sm text-[#704638] py-4">
              Incoming collector orders, commission enquiries, and messages will appear here.
            </p>
          ) : (
            <ul className="divide-y divide-[#704638]/15">
              {recentActivity.map((item) => (
                <li key={item.id} className="py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#A85F48]">
                      {item.type} · {formatStudioDate(item.date)}
                    </p>
                    <Link
                      to={item.to}
                      className="text-sm text-[#3A281F] hover:text-[#A85F48] font-medium block truncate"
                    >
                      {item.title}
                    </Link>
                  </div>
                  <RequestStatusBadge status={item.status} kind={item.kind} className="shrink-0" />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recently Updated Artworks */}
        <section className="lg:col-span-5 studio-glass-strong p-5 sm:p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-semibold text-[#2B1C14]">Latest Works</h2>
            <Link
              to="/artworks"
              className="text-xs uppercase tracking-[0.12em] text-[#9A4F38] font-medium hover:underline"
            >
              Manage All
            </Link>
          </div>

          {artworks.length === 0 ? (
            <p className="text-sm text-[#704638] py-4">
              No artworks uploaded yet. Add your first artwork to begin curating.
            </p>
          ) : (
            <ul className="space-y-3">
              {artworks.slice(0, 5).map((art) => (
                <li key={art.id}>
                  <Link
                    to={`/artworks/${art.id}/edit`}
                    className="flex items-center gap-3.5 p-2.5 bg-[#FAF2E8]/75 border border-[#704638]/12 hover:border-[#A85F48]/45 rounded-xl transition-all"
                  >
                    <div className="studio-frame-thumb shrink-0">
                      <img
                        src={getArtworkImageSrc(art.preview_image_path || art.original_image_path)}
                        alt={art.alt_text || art.title}
                        className="h-12 w-12 object-contain block"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#2B1C14] truncate">{art.title}</p>
                      <p className="text-xs text-[#704638]">
                        {art.is_published ? 'Published' : 'Draft'}
                        {art.show_on_homepage ? ' · Homepage' : ''}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
