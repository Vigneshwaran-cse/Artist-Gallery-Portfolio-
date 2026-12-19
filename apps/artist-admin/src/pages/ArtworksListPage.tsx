import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckSquare,
  Columns2,
  Edit2,
  Eye,
  EyeOff,
  Home,
  ImagePlus,
  PlusCircle,
  Search,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import {
  ARTWORK_TYPE_LABELS,
  FRAME_STYLE_META,
  MAX_ARTWORK_IMAGE_BYTES,
  formatArtworkPrice,
  type ArtworkAvailability,
  type ArtworkType,
  type ArtworkWithDetails,
  type FrameStyle,
} from '@atelier/shared-types';
import {
  AvailabilityBadge,
  EditorialEmptyState,
  EditorialModal,
  StudioButton,
  StudioInput,
  StudioNotice,
  StudioSelect,
  StudioSpinner,
} from '@atelier/shared-ui';
import {
  addArtworkGalleryImageAdmin,
  bulkUpdateArtworksAdmin,
  deleteArtworkAdmin,
  updateArtworkAdmin,
  uploadArtworkImage,
  validateImageFile,
} from '@atelier/supabase-client';
import {
  useAdminCatalogSync,
  useAllArtworksAdmin,
  useAllCategoriesAdmin,
  useStudioCopyAdmin,
} from '../hooks/useAdminQueries';
import { getMissingArtworkFields, getPublishBlockers } from '../lib/artworkReadiness';
import { getArtworkImageSrc, requireAdminClient } from '../lib/supabase';

type StatusFilter =
  | 'all'
  | 'published'
  | 'draft'
  | 'needs_confirmation'
  | 'homepage_recommended'
  | 'homepage';

interface BulkConfirmState {
  title: string;
  description: string;
  confirmLabel: string;
  updates: Parameters<typeof bulkUpdateArtworksAdmin>[2];
}

export const ArtworksListPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialFilter = (searchParams.get('filter') as StatusFilter) || 'all';
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialFilter);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [search, setSearch] = useState('');
  const [actionNotice, setActionNotice] = useState<{
    tone: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [compareTarget, setCompareTarget] = useState<ArtworkWithDetails | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ArtworkWithDetails | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Bulk editing controls
  const [bulkCategoryId, setBulkCategoryId] = useState<string>('');
  const [bulkFormat, setBulkFormat] = useState<string>('');
  const [bulkAvailability, setBulkAvailability] = useState<string>('');
  const [bulkMedium, setBulkMedium] = useState<string>('');
  const [bulkFrame, setBulkFrame] = useState<string>('');
  const [bulkConfirm, setBulkConfirm] = useState<BulkConfirmState | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const {
    data: artworks = [],
    isLoading,
    error: artworksError,
  } = useAllArtworksAdmin();
  const { data: categories = [] } = useAllCategoriesAdmin();
  const { data: studioCopy } = useStudioCopyAdmin();
  const syncCatalog = useAdminCatalogSync();
  const currency = studioCopy?.currency ?? 'INR';

  const filtered = useMemo(() => {
    return artworks.filter((art) => {
      const missingCount = getMissingArtworkFields(art).length;
      if (statusFilter === 'published' && !art.is_published) return false;
      if (statusFilter === 'draft' && art.is_published) return false;
      if (statusFilter === 'needs_confirmation' && missingCount === 0) return false;
      if (statusFilter === 'homepage_recommended' && !art.homepage_recommended) return false;
      if (statusFilter === 'homepage' && !art.show_on_homepage) return false;
      if (categoryFilter && art.category_id !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${art.artwork_number ?? ''} ${art.title} ${art.medium ?? ''} ${art.source_filename ?? ''} ${art.original_filename ?? ''} ${art.restored_filename ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [artworks, statusFilter, categoryFilter, search]);

  const selectedArtworks = useMemo(
    () => artworks.filter((a) => selectedIds.has(a.id)),
    [artworks, selectedIds],
  );

  const featuredSequence = useMemo(
    () =>
      artworks
        .filter((a) => a.show_on_homepage)
        .sort((a, b) => {
          const rankA = a.featured_order && a.featured_order > 0 ? a.featured_order : a.homepage_order || 9999;
          const rankB = b.featured_order && b.featured_order > 0 ? b.featured_order : b.homepage_order || 9999;
          return rankA - rankB;
        }),
    [artworks],
  );

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((art) => selectedIds.has(art.id));

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const art of filtered) next.delete(art.id);
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const art of filtered) next.add(art.id);
        return next;
      });
    }
  };

  const handleTogglePublish = async (art: ArtworkWithDetails) => {
    setActionNotice(null);
    if (!art.is_published) {
      const blockers = getPublishBlockers(art);
      if (blockers.length > 0) {
        setActionNotice({
          tone: 'error',
          message: `Cannot publish "${art.title}" yet. Complete: ${blockers.join(', ')}.`,
        });
        return;
      }
    }

    try {
      const client = requireAdminClient();
      const nextPublished = !art.is_published;
      await updateArtworkAdmin(client, art.id, {
        is_published: nextPublished,
        ...(nextPublished ? {} : { show_on_homepage: false }),
        ...(nextPublished && art.preview_image_path ? { restoration_approved: true } : {}),
        metadata_complete: getMissingArtworkFields(art).length === 0,
      });
      syncCatalog('artworks');
      setActionNotice({
        tone: 'success',
        message: !art.is_published
          ? `Published "${art.title}" to the public gallery.`
          : `Moved "${art.title}" back to drafts.`,
      });
    } catch (err) {
      setActionNotice({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to update publication status.',
      });
    }
  };

  const handleReplacePresentation = async (art: ArtworkWithDetails, file: File) => {
    setActionNotice(null);
    const check = validateImageFile(file, MAX_ARTWORK_IMAGE_BYTES);
    if (!check.valid) {
      setActionNotice({ tone: 'error', message: check.reason });
      return;
    }
    try {
      const client = requireAdminClient();
      const uploaded = await uploadArtworkImage(client, file, undefined, 'restored');
      await updateArtworkAdmin(client, art.id, {
        preview_image_path: uploaded.storagePath,
        ...(uploaded.dimensions
          ? {
              image_width: uploaded.dimensions.width,
              image_height: uploaded.dimensions.height,
            }
          : {}),
        restoration_approved: true,
      });
      await addArtworkGalleryImageAdmin(
        client,
        art.id,
        uploaded.storagePath,
        art.alt_text || art.title,
        1,
        {
          imageRole: 'restored',
          isApproved: true,
          sourceFilename: file.name,
          sourceHash: uploaded.sha256,
        },
      );
      syncCatalog('artworks');
      setActionNotice({
        tone: 'success',
        message: `Replaced presentation image for "${art.title}".`,
      });
    } catch (err) {
      setActionNotice({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to replace presentation image.',
      });
    }
  };

  const handleToggleHomepage = async (art: ArtworkWithDetails) => {
    setActionNotice(null);
    if (!art.show_on_homepage && !art.is_published) {
      setActionNotice({
        tone: 'error',
        message: `Publish "${art.title}" before displaying it on the public homepage.`,
      });
      return;
    }
    try {
      const client = requireAdminClient();
      const enableHome = !art.show_on_homepage;
      const nextRank =
        enableHome && !(art.featured_order && art.featured_order > 0) && !art.homepage_order
          ? featuredSequence.length + 1
          : (art.featured_order ?? art.homepage_order ?? 0);
      await updateArtworkAdmin(client, art.id, {
        show_on_homepage: enableHome,
        ...(enableHome ? { featured_order: nextRank, homepage_order: nextRank } : {}),
      });
      syncCatalog('artworks');
    } catch (err) {
      setActionNotice({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to update homepage setting.',
      });
    }
  };

  const handleHomepageOrderChange = async (art: ArtworkWithDetails, nextOrder: number) => {
    setActionNotice(null);
    const safeOrder = Number.isNaN(nextOrder) ? 0 : Math.max(0, nextOrder);
    try {
      const client = requireAdminClient();
      await updateArtworkAdmin(client, art.id, {
        featured_order: safeOrder,
        homepage_order: safeOrder,
      });
      syncCatalog('artworks');
    } catch (err) {
      setActionNotice({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to update featured order.',
      });
    }
  };

  const handleMoveFeaturedOrder = async (art: ArtworkWithDetails, direction: 'up' | 'down') => {
    const idx = featuredSequence.findIndex((item) => item.id === art.id);
    if (idx < 0) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= featuredSequence.length) return;

    setActionNotice(null);
    try {
      const client = requireAdminClient();
      const reordered = [...featuredSequence];
      const current = reordered[idx]!;
      reordered[idx] = reordered[swapIdx]!;
      reordered[swapIdx] = current;

      await Promise.all(
        reordered.map((item, position) => {
          const nextRank = position + 1;
          return updateArtworkAdmin(client, item.id, {
            featured_order: nextRank,
            homepage_order: nextRank,
          });
        }),
      );
      syncCatalog('artworks');
    } catch (err) {
      setActionNotice({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to reorder featured works.',
      });
    }
  };

  const prepareBulkMetadataSave = () => {
    setActionNotice(null);
    if (selectedArtworks.length === 0) return;

    const updates: Parameters<typeof bulkUpdateArtworksAdmin>[2] = {};
    const summaryParts: string[] = [];

    if (bulkCategoryId) {
      updates.category_id = bulkCategoryId;
      const catName = categories.find((c) => c.id === bulkCategoryId)?.name ?? 'Selected category';
      summaryParts.push(`Category -> ${catName}`);
    }
    if (bulkFormat) {
      updates.artwork_type = bulkFormat as ArtworkType;
      summaryParts.push(
        `Format -> ${ARTWORK_TYPE_LABELS[bulkFormat as ArtworkType] ?? bulkFormat}`,
      );
    }
    if (bulkAvailability) {
      updates.availability = bulkAvailability as ArtworkAvailability;
      summaryParts.push(`Availability -> ${bulkAvailability}`);
    }
    if (bulkMedium.trim()) {
      updates.medium = bulkMedium.trim();
      summaryParts.push(`Medium -> ${bulkMedium.trim()}`);
    }
    if (bulkFrame) {
      updates.frame_style = bulkFrame as FrameStyle;
      summaryParts.push(`Frame -> ${FRAME_STYLE_META[bulkFrame as FrameStyle].label}`);
    }

    if (summaryParts.length === 0) {
      setActionNotice({
        tone: 'info',
        message: 'Choose at least one bulk metadata field (Category, Format, Availability, Medium, or Frame) to apply.',
      });
      return;
    }

    setBulkConfirm({
      title: `Confirm Bulk Metadata Save (${selectedArtworks.length} works)`,
      description: `Apply ${summaryParts.join('; ')} to ${selectedArtworks.length} selected artwork(s)?`,
      confirmLabel: 'Confirm & Save Changes',
      updates,
    });
  };

  const prepareBulkPublish = () => {
    setActionNotice(null);
    if (selectedArtworks.length === 0) return;

    const incomplete: string[] = [];
    for (const art of selectedArtworks) {
      const blockers = getPublishBlockers(art);
      if (blockers.length > 0) {
        incomplete.push(`#${art.artwork_number ?? '—'} "${art.title}" (needs: ${blockers.join(', ')})`);
      }
    }

    if (incomplete.length > 0) {
      setActionNotice({
        tone: 'error',
        message: `Bulk publish blocked — complete mandatory fields first for: ${incomplete.join(' | ')}`,
      });
      return;
    }

    setBulkConfirm({
      title: `Confirm Bulk Publish (${selectedArtworks.length} works)`,
      description: `You are about to approve restored presentation images and publish ${selectedArtworks.length} artwork(s) live to the public gallery: ${selectedArtworks
        .map((a) => `"${a.title}"`)
        .join(', ')}.`,
      confirmLabel: 'Approve & Publish Selected',
      updates: {
        is_published: true,
        restoration_approved: true,
        metadata_complete: true,
      },
    });
  };

  const executeBulkConfirmed = async () => {
    if (!bulkConfirm) return;
    setBulkBusy(true);
    setActionNotice(null);
    try {
      const client = requireAdminClient();
      const count = await bulkUpdateArtworksAdmin(
        client,
        Array.from(selectedIds),
        bulkConfirm.updates,
      );
      syncCatalog('artworks');
      setBulkConfirm(null);
      setActionNotice({
        tone: 'success',
        message: `Updated ${count} artwork record(s) successfully.`,
      });
      setBulkCategoryId('');
      setBulkFormat('');
      setBulkAvailability('');
      setBulkMedium('');
      setBulkFrame('');
    } catch (err) {
      setActionNotice({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Bulk update failed.',
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionNotice(null);
    try {
      const client = requireAdminClient();
      await deleteArtworkAdmin(client, deleteTarget.id);
      syncCatalog('artworks');
      setDeleteTarget(null);
    } catch (err) {
      setActionNotice({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to delete artwork.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#704638]/18 pb-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <p className="text-[12px] uppercase tracking-[0.2em] text-[#9A4F38] font-semibold">
              Catalog &amp; Bulk Curation
            </p>
            <span className="h-[1.5px] w-8 bg-[#A85F48]/50" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#2B1C14]">
            Artworks &amp; Drafts
          </h1>
        </div>

        <Link
          to="/artworks/new"
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#A85F48] text-[#F7F1E8] hover:bg-[#704638] text-xs uppercase tracking-[0.14em] rounded-full shadow-[0_10px_22px_-8px_rgba(168,95,72,0.55)] transition-colors"
        >
          <PlusCircle className="h-4 w-4" /> Upload Artwork
        </Link>
      </header>

      {artworksError && (
        <StudioNotice
          tone="error"
          title="Unable to load studio artworks"
          message={
            artworksError instanceof Error
              ? artworksError.message
              : 'Failed to load artworks.'
          }
        />
      )}

      {actionNotice && (
        <StudioNotice tone={actionNotice.tone} message={actionNotice.message} />
      )}

      {/* Filter Bar */}
      <div className="flex flex-col xl:flex-row gap-3 items-stretch xl:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['all', 'All'],
              ['draft', 'Drafts'],
              ['published', 'Published'],
              ['needs_confirmation', 'Missing Info'],
              ['homepage_recommended', 'Homepage Suggested'],
              ['homepage', 'On Homepage'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-4 py-2 text-xs uppercase tracking-[0.12em] rounded-full border transition-all ${
                statusFilter === key
                  ? 'bg-[#3A281F] text-[#F7F1E8] border-[#3A281F] shadow-sm'
                  : 'studio-glass text-[#3A281F] hover:text-[#A85F48] hover:border-[#A85F48]/45'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#704638]" />
            <StudioInput
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search #, title, or filename..."
              className="pl-9 sm:w-60"
            />
          </div>

          <StudioSelect
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="sm:w-52"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </StudioSelect>
        </div>
      </div>

      {/* Bulk Selection & Actions Bar */}
      {filtered.length > 0 && (
        <div className="studio-glass-strong p-4 rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={toggleSelectAllVisible}
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#3A281F] font-medium"
            >
              {allVisibleSelected ? (
                <CheckSquare className="h-4 w-4 text-[#A85F48]" />
              ) : (
                <Square className="h-4 w-4 text-[#704638]" />
              )}
              {allVisibleSelected
                ? `Deselect All Visible (${filtered.length})`
                : `Select All Visible (${filtered.length})`}
            </button>

            <span className="text-xs text-[#704638]">
              {selectedArtworks.length} selected for bulk action
            </span>
          </div>

          {selectedArtworks.length > 0 && (
            <div className="pt-3 border-t border-[#704638]/15 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <StudioSelect
                  aria-label="Bulk Category"
                  value={bulkCategoryId}
                  onChange={(e) => setBulkCategoryId(e.target.value)}
                >
                  <option value="">Set Category...</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </StudioSelect>

                <StudioSelect
                  aria-label="Bulk Format"
                  value={bulkFormat}
                  onChange={(e) => setBulkFormat(e.target.value)}
                >
                  <option value="">Confirm Format...</option>
                  <option value="physical">Original Physical</option>
                  <option value="digital">Digital Edition</option>
                  <option value="both">Physical &amp; Digital</option>
                </StudioSelect>

                <StudioSelect
                  aria-label="Bulk Availability"
                  value={bulkAvailability}
                  onChange={(e) => setBulkAvailability(e.target.value)}
                >
                  <option value="">Confirm Availability...</option>
                  <option value="available">Available</option>
                  <option value="reserved">Reserved</option>
                  <option value="sold">Collected / Sold</option>
                  <option value="commission_only">Commission Only</option>
                </StudioSelect>

                <StudioInput
                  aria-label="Bulk Medium"
                  value={bulkMedium}
                  onChange={(e) => setBulkMedium(e.target.value)}
                  placeholder="Set Medium (optional)..."
                />

                <StudioSelect
                  aria-label="Bulk Frame Style"
                  value={bulkFrame}
                  onChange={(e) => setBulkFrame(e.target.value)}
                >
                  <option value="">Set Frame Style...</option>
                  {Object.entries(FRAME_STYLE_META).map(([key, meta]) => (
                    <option key={key} value={key}>
                      {meta.label}
                    </option>
                  ))}
                </StudioSelect>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <StudioButton size="sm" variant="secondary" onClick={prepareBulkMetadataSave}>
                  Bulk Save Metadata
                </StudioButton>

                <StudioButton
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setBulkConfirm({
                      title: `Approve Restored Images (${selectedArtworks.length} works)`,
                      description: `Mark the restored presentation images for ${selectedArtworks.length} selected artwork(s) as artist-approved? This does not publish them yet.`,
                      confirmLabel: 'Approve Presentation Images',
                      updates: { restoration_approved: true },
                    })
                  }
                >
                  Approve Restored Images
                </StudioButton>

                <StudioButton size="sm" variant="primary" onClick={prepareBulkPublish}>
                  Bulk Publish Selected
                </StudioButton>

                <StudioButton
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setBulkConfirm({
                      title: `Unpublish Selected (${selectedArtworks.length} works)`,
                      description: `Return ${selectedArtworks.length} selected artwork(s) to unpublished draft status and remove from homepage?`,
                      confirmLabel: 'Move to Drafts',
                      updates: { is_published: false, show_on_homepage: false },
                    })
                  }
                >
                  Move to Drafts
                </StudioButton>
              </div>
            </div>
          )}
        </div>
      )}

      {isLoading ? (
        <StudioSpinner label="Loading artworks" />
      ) : filtered.length === 0 ? (
        <EditorialEmptyState
          title="No Matching Artworks"
          description="Upload a new painting or adjust your active filters to view your collection."
          action={
            <Link
              to="/artworks/new"
              className="inline-flex items-center px-6 py-2.5 bg-[#A85F48] text-[#F7F1E8] text-xs uppercase tracking-[0.14em] rounded-[2px]"
            >
              Upload Artwork
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((art) => {
            const isSelected = selectedIds.has(art.id);
            const missingFields = getMissingArtworkFields(art);
            const displayPath = art.preview_image_path || art.original_image_path;

            return (
              <div
                key={art.id}
                className={`p-4 sm:p-5 rounded-2xl flex flex-col lg:flex-row lg:items-center gap-4 transition-all ${
                  isSelected
                    ? 'studio-glass-strong ring-2 ring-[#A85F48]/55'
                    : 'studio-glass hover:border-[#A85F48]/45'
                }`}
              >
                <div className="flex items-start sm:items-center gap-3.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleSelectOne(art.id)}
                    aria-label={`Select ${art.title}`}
                    className="mt-1 sm:mt-0 text-[#3A281F]"
                  >
                    {isSelected ? (
                      <CheckSquare className="h-5 w-5 text-[#A85F48]" />
                    ) : (
                      <Square className="h-5 w-5 text-[#704638]/70" />
                    )}
                  </button>

                  <Link to={`/artworks/${art.id}/edit`} className="shrink-0">
                    {displayPath ? (
                      <div className="studio-frame-thumb inline-block">
                        <img
                          src={getArtworkImageSrc(displayPath)}
                          alt={art.alt_text || art.title}
                          className="h-24 w-24 object-contain block"
                        />
                      </div>
                    ) : (
                      <div className="h-24 w-24 bg-[#F7F1E8] border border-dashed border-[#A85F48]/40 flex items-center justify-center text-[11px] text-[#704638] text-center p-2">
                        No Image
                      </div>
                    )}
                  </Link>
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {art.artwork_number && (
                      <span className="px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] bg-[#3A281F] text-[#F7F1E8] rounded-[2px]">
                        #{String(art.artwork_number).padStart(2, '0')}
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] rounded-[2px] border ${
                        art.is_published
                          ? 'bg-[#89917A]/20 text-[#28382D] border-[#89917A]/45'
                          : 'bg-[#E9DCCE] text-[#704638] border-[#704638]/25'
                      }`}
                    >
                      {art.is_published ? 'Published' : 'Draft'}
                    </span>
                    <AvailabilityBadge availability={art.availability} />
                    {art.homepage_recommended && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] bg-[#D8B6A5]/35 text-[#3A281F] border border-[#A85F48]/35 rounded-[2px]">
                        <Sparkles className="h-3 w-3" /> Homepage Suggested
                        {art.homepage_recommended_order
                          ? ` #${art.homepage_recommended_order}`
                          : ''}
                      </span>
                    )}
                    {missingFields.length > 0 && (
                      <span
                        title={missingFields.join(', ')}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] uppercase tracking-[0.1em] bg-[#F8ECE9] text-[#8C2F26] border border-[#8C2F26]/30 rounded-[2px]"
                      >
                        <AlertTriangle className="h-3 w-3" /> {missingFields.length} Missing
                      </span>
                    )}
                  </div>

                  <h2 className="font-serif text-2xl text-[#3A281F] truncate">{art.title}</h2>

                  <p className="text-xs text-[#704638]">
                    {[
                      art.category?.name ?? 'Uncategorized',
                      ARTWORK_TYPE_LABELS[art.artwork_type],
                      art.medium ?? 'Medium pending',
                      formatArtworkPrice(art.price, art.price_on_request, currency),
                    ].join(' · ')}
                  </p>

                  <p className="text-[11px] text-[#704638]/85">
                    {art.original_image_path && art.preview_image_path
                      ? 'Images: Original + Restored Candidate linked'
                      : art.preview_image_path
                        ? `Images: Restored Candidate linked · Original missing (${art.original_filename ?? 'not uploaded'})`
                        : art.original_image_path
                          ? 'Images: Original linked'
                          : 'Images: Missing'}
                  </p>
                </div>

                {/* Per-Artwork Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCompareTarget(art)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase tracking-[0.1em] rounded-[2px] border border-[#704638]/30 bg-[#F7F1E8] text-[#3A281F] hover:border-[#A85F48]"
                  >
                    <Columns2 className="h-3.5 w-3.5" /> Compare
                  </button>

                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase tracking-[0.1em] rounded-[2px] border border-[#704638]/30 bg-[#F7F1E8] text-[#3A281F] hover:border-[#A85F48] cursor-pointer">
                    <ImagePlus className="h-3.5 w-3.5" /> Replace Img
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleReplacePresentation(art, file);
                        e.target.value = '';
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => void handleToggleHomepage(art)}
                    title="Toggle Homepage Inclusion"
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase tracking-[0.1em] rounded-[2px] border transition-colors ${
                      art.show_on_homepage
                        ? 'bg-[#28382D] text-[#F7F1E8] border-[#28382D]'
                        : 'bg-[#F7F1E8] text-[#704638] border-[#704638]/30 hover:border-[#A85F48]'
                    }`}
                  >
                    <Home className="h-3.5 w-3.5" />
                    {art.show_on_homepage ? 'On Home' : 'Home Off'}
                  </button>

                  {art.show_on_homepage && (
                    <div className="inline-flex items-center gap-1 text-xs text-[#704638]">
                      <input
                        key={`order-${art.id}-${art.featured_order ?? art.homepage_order}`}
                        type="number"
                        min={0}
                        aria-label={`Featured order for ${art.title}`}
                        defaultValue={art.featured_order ?? art.homepage_order}
                        onBlur={(e) =>
                          void handleHomepageOrderChange(art, Number(e.target.value))
                        }
                        className="w-14 px-2 py-1.5 bg-[#F7F1E8] border border-[#704638]/30 rounded-[2px] text-xs text-[#3A281F]"
                      />
                      <button
                        type="button"
                        onClick={() => void handleMoveFeaturedOrder(art, 'up')}
                        disabled={featuredSequence[0]?.id === art.id}
                        aria-label={`Move ${art.title} earlier in featured order`}
                        title="Move earlier in featured order"
                        className="p-1.5 border border-[#704638]/30 bg-[#F7F1E8] text-[#3A281F] hover:border-[#A85F48] disabled:opacity-35 rounded-[2px]"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleMoveFeaturedOrder(art, 'down')}
                        disabled={featuredSequence[featuredSequence.length - 1]?.id === art.id}
                        aria-label={`Move ${art.title} later in featured order`}
                        title="Move later in featured order"
                        className="p-1.5 border border-[#704638]/30 bg-[#F7F1E8] text-[#3A281F] hover:border-[#A85F48] disabled:opacity-35 rounded-[2px]"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleTogglePublish(art)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase tracking-[0.1em] rounded-[2px] border border-[#704638]/30 bg-[#F7F1E8] text-[#3A281F] hover:border-[#A85F48]"
                  >
                    {art.is_published ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> Unpublish
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" /> Publish
                      </>
                    )}
                  </button>

                  <Link
                    to={`/artworks/${art.id}/edit`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs uppercase tracking-[0.1em] rounded-[2px] bg-[#A85F48] text-[#F7F1E8] hover:bg-[#704638]"
                  >
                    <Edit2 className="h-3.5 w-3.5" /> Edit
                  </Link>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(art)}
                    aria-label={`Delete ${art.title}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[2px] border border-[#8C2F26]/30 text-[#8C2F26] hover:bg-[#F8ECE9]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Side-by-Side Comparison & Notes Modal */}
      <EditorialModal
        open={Boolean(compareTarget)}
        onClose={() => setCompareTarget(null)}
        subtitle={`Artwork #${compareTarget?.artwork_number ?? '—'}`}
        title={compareTarget?.title ?? 'Original vs Restored Comparison'}
        maxWidthClassName="max-w-4xl"
      >
        {compareTarget && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-[#704638]/25 bg-[#F3EBDD] p-4 rounded-[2px] space-y-2">
                <p className="text-xs uppercase tracking-[0.14em] text-[#3A281F] font-medium">
                  Original Source Image
                </p>
                {compareTarget.original_image_path ? (
                  <img
                    src={getArtworkImageSrc(compareTarget.original_image_path)}
                    alt={`${compareTarget.title} original`}
                    className="max-h-72 w-full object-contain bg-white p-2 border border-[#704638]/15"
                  />
                ) : (
                  <div className="h-56 bg-[#F7F1E8] border border-dashed border-[#A85F48]/40 flex flex-col items-center justify-center text-center p-4 text-xs text-[#704638] space-y-1">
                    <p className="font-medium text-[#3A281F]">Original source file not uploaded</p>
                    {compareTarget.original_filename && (
                      <p>Expected filename: {compareTarget.original_filename}</p>
                    )}
                  </div>
                )}
              </div>

              <div className="border border-[#704638]/25 bg-[#F3EBDD] p-4 rounded-[2px] space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#3A281F] font-medium">
                    Restored Presentation Candidate
                  </p>
                  <span className="text-[11px] uppercase tracking-[0.1em] text-[#A85F48]">
                    {compareTarget.restoration_approved ? 'Approved' : 'Awaiting Approval'}
                  </span>
                </div>
                {compareTarget.preview_image_path ? (
                  <img
                    src={getArtworkImageSrc(compareTarget.preview_image_path)}
                    alt={`${compareTarget.title} restored presentation`}
                    className="max-h-72 w-full object-contain bg-white p-2 border border-[#704638]/15"
                  />
                ) : (
                  <div className="h-56 bg-[#F7F1E8] border border-dashed border-[#704638]/30 flex items-center justify-center text-xs text-[#704638]">
                    No restored presentation image
                  </div>
                )}
              </div>
            </div>

            {compareTarget.restoration_notes && (
              <div className="bg-[#F3EBDD] border border-[#704638]/20 p-4 rounded-[2px] space-y-1">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#A85F48]">
                  Internal Restoration Notes (Private)
                </p>
                <p className="text-sm text-[#3A281F] leading-relaxed">
                  {compareTarget.restoration_notes}
                </p>
              </div>
            )}

            {getMissingArtworkFields(compareTarget).length > 0 && (
              <div className="bg-[#F8ECE9] border border-[#8C2F26]/30 p-4 rounded-[2px] space-y-1">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#8C2F26] font-medium">
                  Outstanding Confirmation Checklist
                </p>
                <ul className="list-disc pl-5 text-xs text-[#5E211D] space-y-0.5">
                  {getMissingArtworkFields(compareTarget).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex justify-end gap-3">
              <StudioButton variant="secondary" onClick={() => setCompareTarget(null)}>
                Close
              </StudioButton>
              <Link
                to={`/artworks/${compareTarget.id}/edit`}
                onClick={() => setCompareTarget(null)}
                className="inline-flex items-center px-5 py-2.5 bg-[#A85F48] text-[#F7F1E8] text-xs uppercase tracking-[0.12em] rounded-[2px]"
              >
                Open Full Editor
              </Link>
            </div>
          </div>
        )}
      </EditorialModal>

      {/* Bulk Confirmation Modal */}
      <EditorialModal
        open={Boolean(bulkConfirm)}
        onClose={() => setBulkConfirm(null)}
        title={bulkConfirm?.title ?? 'Confirm Bulk Action'}
        subtitle="Explicit Confirmation Required"
        maxWidthClassName="max-w-lg"
      >
        <div className="space-y-5">
          <p className="text-sm text-[#3A281F] leading-relaxed">{bulkConfirm?.description}</p>
          <div className="flex justify-end gap-3">
            <StudioButton variant="secondary" onClick={() => setBulkConfirm(null)}>
              Cancel
            </StudioButton>
            <StudioButton
              variant="primary"
              loading={bulkBusy}
              onClick={() => void executeBulkConfirmed()}
            >
              {bulkConfirm?.confirmLabel}
            </StudioButton>
          </div>
        </div>
      </EditorialModal>

      {/* Delete Confirmation Modal */}
      <EditorialModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Artwork"
        subtitle="Confirm Action"
        maxWidthClassName="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#704638] leading-relaxed">
            Are you sure you want to remove <strong>{deleteTarget?.title}</strong>? If any order
            requests reference this artwork, consider unpublishing or marking it Collected instead.
          </p>
          <div className="flex justify-end gap-3">
            <StudioButton variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </StudioButton>
            <StudioButton
              variant="danger"
              loading={deleting}
              onClick={() => void confirmDelete()}
            >
              Delete Artwork
            </StudioButton>
          </div>
        </div>
      </EditorialModal>
    </div>
  );
};
