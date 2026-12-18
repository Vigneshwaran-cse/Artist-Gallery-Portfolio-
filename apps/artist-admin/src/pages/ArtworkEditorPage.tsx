import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import {
  FRAME_STYLE_META,
  MAX_ARTWORK_IMAGE_BYTES,
  artworkPublishValidationSchema,
  slugify,
  type ArtworkImage,
  type FrameStyle,
} from '@atelier/shared-types';
import {
  ArtworkFrame,
  FieldWrapper,
  StudioButton,
  StudioInput,
  StudioNotice,
  StudioSelect,
  StudioSpinner,
  StudioTextarea,
} from '@atelier/shared-ui';
import {
  addArtworkGalleryImageAdmin,
  checkDuplicateSourceHash,
  createArtworkAdmin,
  deleteArtworkGalleryImageAdmin,
  updateArtworkAdmin,
  uploadArtworkImage,
  validateImageFile,
} from '@atelier/supabase-client';
import {
  useAdminCatalogSync,
  useAllCategoriesAdmin,
  useArtworkByIdAdmin,
} from '../hooks/useAdminQueries';
import { getMissingArtworkFields } from '../lib/artworkReadiness';
import { getArtworkImageSrc, requireAdminClient } from '../lib/supabase';

export const ArtworkEditorPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const syncCatalog = useAdminCatalogSync();

  const { data: existingArtwork, isLoading: loadingArtwork } = useArtworkByIdAdmin(id);
  const { data: categories = [] } = useAllCategoriesAdmin();

  const [originalPath, setOriginalPath] = useState<string>('');
  const [restoredPath, setRestoredPath] = useState<string>('');
  const [sourceFilename, setSourceFilename] = useState<string | null>(null);
  const [sourceHash, setSourceHash] = useState<string | null>(null);
  const [imageDimensions, setImageDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [additionalImages, setAdditionalImages] = useState<ArtworkImage[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const form = useForm({
    resolver: zodResolver(artworkPublishValidationSchema),
    defaultValues: {
      title: '',
      slug: '',
      description: '',
      category_id: null as string | null,
      artwork_type: 'needs_artist_confirmation' as
        | 'physical'
        | 'digital'
        | 'both'
        | 'needs_artist_confirmation',
      medium: '',
      dimensions: '',
      price: null as number | null,
      price_on_request: false,
      availability: 'needs_confirmation' as
        | 'available'
        | 'reserved'
        | 'sold'
        | 'commission_only'
        | 'needs_confirmation',
      frame_style: 'classic_espresso' as FrameStyle,
      artist_credit: '',
      alt_text: '',
      restoration_notes: '',
      restoration_approved: false,
      is_published: false,
      show_on_homepage: false,
      featured_order: 0,
      homepage_order: 0,
      gallery_order: 0,
    },
  });

  useEffect(() => {
    if (!existingArtwork) return;
    setOriginalPath(existingArtwork.original_image_path ?? '');
    setRestoredPath(existingArtwork.preview_image_path ?? '');
    setSourceFilename(existingArtwork.source_filename ?? null);
    setSourceHash(existingArtwork.source_hash ?? null);
    if (existingArtwork.image_width && existingArtwork.image_height) {
      setImageDimensions({
        width: existingArtwork.image_width,
        height: existingArtwork.image_height,
      });
    }
    setAdditionalImages(existingArtwork.additional_images ?? []);

    form.reset({
      title: existingArtwork.title,
      slug: existingArtwork.slug,
      description: existingArtwork.description ?? '',
      category_id: existingArtwork.category_id,
      artwork_type: existingArtwork.artwork_type,
      medium: existingArtwork.medium ?? '',
      dimensions: existingArtwork.dimensions ?? '',
      price: existingArtwork.price,
      price_on_request: existingArtwork.price_on_request,
      availability: existingArtwork.availability,
      frame_style: existingArtwork.frame_style,
      artist_credit: existingArtwork.artist_credit ?? '',
      alt_text: existingArtwork.alt_text ?? '',
      restoration_notes: existingArtwork.restoration_notes ?? '',
      restoration_approved: existingArtwork.restoration_approved ?? false,
      is_published: existingArtwork.is_published,
      show_on_homepage: existingArtwork.show_on_homepage,
      featured_order: existingArtwork.featured_order ?? existingArtwork.homepage_order ?? 0,
      homepage_order: existingArtwork.homepage_order,
      gallery_order: existingArtwork.gallery_order,
    });
  }, [existingArtwork, form]);

  const watchedTitle = form.watch('title');
  const watchedFrameStyle = form.watch('frame_style');
  const watchedPriceOnRequest = form.watch('price_on_request');
  const watchedShowHomepage = form.watch('show_on_homepage');
  const watchedAltText = form.watch('alt_text');
  const watchedFormat = form.watch('artwork_type');
  const watchedAvailability = form.watch('availability');
  const watchedMedium = form.watch('medium');
  const watchedDimensions = form.watch('dimensions');
  const watchedPrice = form.watch('price');
  const watchedRestorationApproved = form.watch('restoration_approved');

  // Auto-generate slug while creating a new artwork unless user edited slug manually
  useEffect(() => {
    if (!isEditing && watchedTitle && !form.getFieldState('slug').isDirty) {
      form.setValue('slug', slugify(watchedTitle));
    }
  }, [isEditing, watchedTitle, form]);

  const activePreviewPath = restoredPath || originalPath;

  const processImageUpload = async (file: File, role: 'original' | 'restored') => {
    setUploadError(null);
    setDuplicateWarning(null);
    const check = validateImageFile(file, MAX_ARTWORK_IMAGE_BYTES);
    if (!check.valid) {
      setUploadError(check.reason);
      return;
    }

    try {
      setUploadProgress(10);
      const client = requireAdminClient();
      const folder = role === 'restored' ? 'restored' : 'originals';
      const result = await uploadArtworkImage(
        client,
        file,
        (pct) => setUploadProgress(pct),
        folder,
      );

      const duplicate = await checkDuplicateSourceHash(client, result.sha256);
      if (duplicate && duplicate.id !== id) {
        setDuplicateWarning(
          `This exact image file is already cataloged under "${duplicate.title}". Proceeding will reference the stored asset without re-duplicating storage.`,
        );
      }

      if (role === 'original') {
        setOriginalPath(result.storagePath);
        if (!restoredPath && !isEditing) {
          setRestoredPath(result.storagePath);
        }
      } else {
        setRestoredPath(result.storagePath);
        form.setValue('restoration_approved', true);
      }

      setSourceFilename(file.name);
      setSourceHash(result.sha256);
      if (result.dimensions) setImageDimensions(result.dimensions);

      if (isEditing && id) {
        await addArtworkGalleryImageAdmin(
          client,
          id,
          result.storagePath,
          watchedAltText || watchedTitle || file.name,
          role === 'original' ? 0 : 1,
          {
            imageRole: role,
            isApproved: true,
            sourceFilename: file.name,
            sourceHash: result.sha256,
          },
        );
        syncCatalog('artworks');
      }

      if (!form.getValues('title')) {
        const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
        form.setValue('title', cleanTitle);
        form.setValue('slug', slugify(cleanTitle));
      }
      if (!form.getValues('alt_text')) {
        form.setValue('alt_text', form.getValues('title') || file.name);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      window.setTimeout(() => setUploadProgress(null), 700);
    }
  };

  const handleAdditionalImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!id) return;
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploadError(null);

    try {
      const client = requireAdminClient();
      for (const file of files) {
        const result = await uploadArtworkImage(client, file, undefined, 'details');
        const added = await addArtworkGalleryImageAdmin(
          client,
          id,
          result.storagePath,
          watchedTitle || file.name,
          additionalImages.length + 2,
          {
            imageRole: 'detail',
            isApproved: true,
            sourceFilename: file.name,
            sourceHash: result.sha256,
          },
        );
        setAdditionalImages((prev) => [...prev, added]);
      }
      syncCatalog('artworks');
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to upload additional artwork image.',
      );
    } finally {
      e.target.value = '';
    }
  };

  const removeAdditionalImage = async (imgId: string) => {
    try {
      const client = requireAdminClient();
      await deleteArtworkGalleryImageAdmin(client, imgId);
      setAdditionalImages((prev) => prev.filter((item) => item.id !== imgId));
      syncCatalog('artworks');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to remove image.');
    }
  };

  const handleSave = (publishMode: boolean) => {
    form.setValue('is_published', publishMode);
    void form.handleSubmit(async (values) => {
      setSaveNotice(null);
      if (!originalPath && !restoredPath) {
        setUploadError('Please upload an artwork image before saving.');
        return;
      }

      if (publishMode && restoredPath && !values.restoration_approved) {
        setSaveNotice({
          tone: 'error',
          message:
            'Please review and approve the restored presentation image before publishing to the public gallery.',
        });
        return;
      }

      try {
        const client = requireAdminClient();
        const isMetadataComplete =
          !values.title.toLowerCase().startsWith('draft —') &&
          values.artwork_type !== 'needs_artist_confirmation' &&
          values.availability !== 'needs_confirmation' &&
          Boolean(values.medium?.trim()) &&
          Boolean(values.alt_text?.trim()) &&
          (values.price_on_request ||
            (values.price !== null &&
              values.price !== undefined &&
              !Number.isNaN(values.price as number)));

        const payload = {
          title: values.title.trim(),
          slug: values.slug.trim(),
          description: values.description?.trim() || null,
          category_id: values.category_id || null,
          artwork_type: values.artwork_type,
          medium: values.medium?.trim() || null,
          dimensions: values.dimensions?.trim() || null,
          price:
            values.price_on_request ||
            values.price === null ||
            Number.isNaN(values.price as number)
              ? null
              : values.price,
          price_on_request: values.price_on_request,
          availability: values.availability,
          original_image_path: originalPath || null,
          preview_image_path: restoredPath || originalPath || null,
          source_filename: sourceFilename,
          source_hash: sourceHash,
          image_width: imageDimensions?.width ?? null,
          image_height: imageDimensions?.height ?? null,
          frame_style: values.frame_style,
          artist_credit: values.artist_credit?.trim() || null,
          alt_text: values.alt_text?.trim() || null,
          restoration_notes: values.restoration_notes?.trim() || null,
          restoration_approved: Boolean(values.restoration_approved),
          metadata_complete: isMetadataComplete,
          is_published: publishMode,
          show_on_homepage: publishMode ? values.show_on_homepage : false,
          featured_order: values.featured_order ?? values.homepage_order,
          homepage_order: values.featured_order ?? values.homepage_order,
          gallery_order: values.gallery_order,
          ...(!isEditing ? { match_status: 'manual_upload' as const } : {}),
        };

        if (isEditing && id) {
          await updateArtworkAdmin(client, id, payload);
          syncCatalog('artworks');
          setSaveNotice({
            tone: 'success',
            message: publishMode
              ? 'Artwork approved, published, and synchronized with the public gallery.'
              : 'Draft changes saved.',
          });
        } else {
          const created = await createArtworkAdmin(client, payload);
          syncCatalog('artworks');
          navigate(`/artworks/${created.id}/edit`, { replace: true });
        }
      } catch (err) {
        setSaveNotice({
          tone: 'error',
          message: err instanceof Error ? err.message : 'Unable to save artwork.',
        });
      }
    })();
  };

  if (isEditing && loadingArtwork) {
    return <StudioSpinner label="Loading artwork record" />;
  }

  const orientationLabel = imageDimensions
    ? imageDimensions.width === imageDimensions.height
      ? 'Square'
      : imageDimensions.width > imageDimensions.height
        ? 'Landscape'
        : 'Portrait'
    : null;

  const liveMissingFields = getMissingArtworkFields({
    id: id ?? 'new',
    title: watchedTitle,
    slug: form.getValues('slug'),
    description: form.getValues('description') ?? null,
    category_id: form.getValues('category_id') ?? null,
    artwork_type: watchedFormat,
    medium: watchedMedium || null,
    dimensions: watchedDimensions || null,
    price: watchedPrice !== undefined && !Number.isNaN(watchedPrice as number) ? watchedPrice : null,
    price_on_request: watchedPriceOnRequest,
    availability: watchedAvailability,
    original_image_path: originalPath || null,
    preview_image_path: restoredPath || null,
    image_width: imageDimensions?.width ?? null,
    image_height: imageDimensions?.height ?? null,
    frame_style: watchedFrameStyle,
    artist_credit: form.getValues('artist_credit') ?? null,
    alt_text: watchedAltText || null,
    restoration_approved: watchedRestorationApproved,
    metadata_complete: false,
    is_published: false,
    show_on_homepage: false,
    homepage_order: 0,
    gallery_order: 0,
    created_by: null,
    created_at: '',
    updated_at: '',
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#704638]/18 pb-5">
        <div>
          <Link
            to="/artworks"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#704638] hover:text-[#A85F48] mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Artworks
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            {existingArtwork?.artwork_number && (
              <span className="px-2.5 py-1 text-xs uppercase tracking-[0.12em] bg-[#3A281F] text-[#F7F1E8] rounded-[2px]">
                Catalogue #{String(existingArtwork.artwork_number).padStart(2, '0')}
              </span>
            )}
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#3A281F]">
              {isEditing ? `Edit "${existingArtwork?.title ?? 'Artwork'}"` : 'Upload New Artwork'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <StudioButton
            variant="secondary"
            loading={form.formState.isSubmitting}
            onClick={() => handleSave(false)}
          >
            Save as Draft
          </StudioButton>
          <StudioButton
            variant="primary"
            loading={form.formState.isSubmitting}
            onClick={() => handleSave(true)}
          >
            Publish to Gallery
          </StudioButton>
        </div>
      </div>

      {/* Missing Mandatory Fields Warning Banner */}
      {liveMissingFields.length > 0 && (
        <div className="bg-[#F8ECE9] border border-[#A85F48]/40 px-5 py-4 rounded-[2px] flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-[#A85F48] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-[#3A281F]">
              Outstanding Artist Confirmation Required ({liveMissingFields.length})
            </p>
            <p className="text-xs text-[#704638]">
              Pending items: {liveMissingFields.join(' · ')}
            </p>
          </div>
        </div>
      )}

      {saveNotice && <StudioNotice tone={saveNotice.tone} message={saveNotice.message} />}
      {uploadError && <StudioNotice tone="error" message={uploadError} />}
      {duplicateWarning && <StudioNotice tone="info" message={duplicateWarning} />}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Left: Side-by-Side Original & Restored Comparison + Frame Preview */}
        <div className="xl:col-span-5 space-y-5">
          {/* Side-by-side Original vs Restored Image Cards */}
          <div className="bg-[#F3EBDD]/80 border border-[#704638]/20 p-5 rounded-[2px] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl text-[#3A281F]">
                Original vs. Restored Comparison
              </h2>
              {imageDimensions && (
                <span className="text-xs text-[#704638]">
                  {imageDimensions.width} × {imageDimensions.height}px · {orientationLabel}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Original Image Slot */}
              <div className="border border-[#704638]/25 bg-[#F7F1E8] p-3 rounded-[2px] space-y-2.5 flex flex-col justify-between">
                <div className="space-y-2">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#3A281F] font-medium">
                    Original Source
                  </p>
                  {originalPath ? (
                    <img
                      src={getArtworkImageSrc(originalPath)}
                      alt={`${watchedTitle} original source`}
                      className="h-44 w-full object-contain bg-white p-1 border border-[#704638]/15"
                    />
                  ) : (
                    <div className="h-44 bg-[#F3EBDD] border border-dashed border-[#A85F48]/45 flex flex-col items-center justify-center text-center p-3 text-xs text-[#704638] space-y-1">
                      <p className="font-medium text-[#3A281F]">Original missing</p>
                      {existingArtwork?.original_filename && (
                        <p className="break-all text-[11px]">
                          Expected: {existingArtwork.original_filename}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[#704638]/35 bg-white text-[11px] uppercase tracking-[0.1em] text-[#3A281F] rounded-[2px] cursor-pointer hover:border-[#A85F48]">
                  <UploadCloud className="h-3.5 w-3.5" />
                  {originalPath ? 'Replace Original' : 'Upload Original'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void processImageUpload(file, 'original');
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              {/* Restored Presentation Image Slot */}
              <div className="border border-[#704638]/25 bg-[#F7F1E8] p-3 rounded-[2px] space-y-2.5 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#3A281F] font-medium">
                      Restored Candidate
                    </p>
                    {watchedRestorationApproved && (
                      <CheckCircle2 className="h-4 w-4 text-[#28382D]" />
                    )}
                  </div>
                  {restoredPath ? (
                    <img
                      src={getArtworkImageSrc(restoredPath)}
                      alt={`${watchedTitle} restored candidate`}
                      className="h-44 w-full object-contain bg-white p-1 border border-[#704638]/15"
                    />
                  ) : (
                    <div className="h-44 bg-[#F3EBDD] border border-dashed border-[#704638]/35 flex items-center justify-center text-center p-3 text-xs text-[#704638]">
                      No restored presentation uploaded
                    </div>
                  )}
                </div>

                <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[#704638]/35 bg-white text-[11px] uppercase tracking-[0.1em] text-[#3A281F] rounded-[2px] cursor-pointer hover:border-[#A85F48]">
                  <ImagePlus className="h-3.5 w-3.5" />
                  {restoredPath ? 'Replace Presentation' : 'Upload Presentation'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void processImageUpload(file, 'restored');
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>

            {restoredPath && (
              <label className="flex items-center gap-2.5 p-3 bg-[#F7F1E8] border border-[#704638]/25 rounded-[2px] text-sm cursor-pointer">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#A85F48]"
                  {...form.register('restoration_approved')}
                />
                <span>Approve restored image as the public gallery presentation</span>
              </label>
            )}

            {uploadProgress !== null && (
              <div className="space-y-1">
                <div className="h-2 w-full bg-[#E9DCCE] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#A85F48] transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#704638]">Uploading {uploadProgress}%</p>
              </div>
            )}
          </div>

          {/* Drag-and-drop zone for new standalone artwork uploads */}
          {!isEditing && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void processImageUpload(file, 'original');
              }}
              className={`border-2 border-dashed rounded-[2px] p-5 text-center transition-colors ${
                dragActive
                  ? 'border-[#A85F48] bg-[#E9DCCE]/60'
                  : 'border-[#704638]/35 bg-[#F3EBDD]/70'
              }`}
            >
              <UploadCloud className="mx-auto h-6 w-6 text-[#A85F48] mb-2" />
              <p className="text-sm font-medium text-[#3A281F]">
                Drag and drop original painting image here
              </p>
              <p className="text-xs text-[#704638] mt-1">
                PNG, JPEG, or WebP up to 15 MB · Full proportions preserved without cropping
              </p>
            </div>
          )}

          {/* Live Framed Preview */}
          {activePreviewPath && (
            <div className="bg-[#F3EBDD]/80 border border-[#704638]/20 p-5 rounded-[2px] space-y-4">
              <div className="flex items-center justify-between text-xs text-[#704638]">
                <span className="uppercase tracking-[0.14em] text-[#3A281F] font-medium">
                  Live Gallery Frame Preview
                </span>
                <span>{FRAME_STYLE_META[watchedFrameStyle].label}</span>
              </div>

              <div className="max-w-[320px] mx-auto">
                <ArtworkFrame
                  src={getArtworkImageSrc(activePreviewPath)}
                  alt={watchedAltText || watchedTitle || 'Artwork preview'}
                  frameStyle={watchedFrameStyle}
                  imageWidth={imageDimensions?.width}
                  imageHeight={imageDimensions?.height}
                />
              </div>
            </div>
          )}

          {/* Additional Gallery Detail Views */}
          {isEditing && (
            <div className="bg-[#F3EBDD]/80 border border-[#704638]/20 p-5 rounded-[2px] space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl text-[#3A281F]">Additional Detail Views</h2>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#704638]/35 bg-[#F7F1E8] text-xs uppercase tracking-[0.1em] rounded-[2px] cursor-pointer hover:border-[#A85F48]">
                  <ImagePlus className="h-3.5 w-3.5" /> Add
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    className="sr-only"
                    onChange={(e) => void handleAdditionalImageUpload(e)}
                  />
                </label>
              </div>

              {additionalImages.length === 0 ? (
                <p className="text-xs text-[#704638]">
                  Optional close-ups, paper texture views, or framed room shots.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  {additionalImages.map((img) => (
                    <div
                      key={img.id}
                      className="relative bg-white border border-[#704638]/20 p-1 rounded-[2px]"
                    >
                      <img
                        src={getArtworkImageSrc(img.storage_path)}
                        alt={img.alt_text || 'Detail view'}
                        className="h-20 w-full object-contain"
                      />
                      <span className="block text-[10px] uppercase tracking-[0.08em] text-[#704638] mt-1 truncate">
                        {img.image_role ?? 'detail'}
                      </span>
                      <button
                        type="button"
                        onClick={() => void removeAdditionalImage(img.id)}
                        aria-label="Remove additional image"
                        className="absolute top-1 right-1 h-6 w-6 inline-flex items-center justify-center bg-[#3A281F]/80 text-white rounded-[2px]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Metadata, Internal Restoration Notes & Placement Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSave(form.getValues('is_published'));
          }}
          className="xl:col-span-7 bg-[#F3EBDD]/70 border border-[#704638]/20 p-6 sm:p-8 rounded-[2px] space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper
              label="Artwork Title"
              htmlFor="art-title"
              error={form.formState.errors.title?.message}
              required
            >
              <StudioInput id="art-title" type="text" {...form.register('title')} />
            </FieldWrapper>

            <FieldWrapper
              label="URL Slug"
              htmlFor="art-slug"
              error={form.formState.errors.slug?.message}
              required
            >
              <StudioInput id="art-slug" type="text" {...form.register('slug')} />
            </FieldWrapper>
          </div>

          <FieldWrapper
            label="Public Curatorial Description"
            htmlFor="art-description"
            error={form.formState.errors.description?.message}
          >
            <StudioTextarea
              id="art-description"
              placeholder="Customer-facing description (never include internal restoration notes here)..."
              {...form.register('description')}
            />
          </FieldWrapper>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FieldWrapper
              label="Category"
              htmlFor="art-category"
              error={form.formState.errors.category_id?.message}
            >
              <StudioSelect
                id="art-category"
                value={form.watch('category_id') ?? ''}
                onChange={(e) => form.setValue('category_id', e.target.value || null)}
              >
                <option value="">Uncategorized</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </StudioSelect>
            </FieldWrapper>

            <FieldWrapper
              label="Artwork Format"
              htmlFor="art-type"
              error={form.formState.errors.artwork_type?.message}
              required
            >
              <StudioSelect id="art-type" {...form.register('artwork_type')}>
                <option value="needs_artist_confirmation">Format Pending Confirmation</option>
                <option value="physical">Original Physical</option>
                <option value="digital">Digital Edition</option>
                <option value="both">Physical &amp; Digital</option>
              </StudioSelect>
            </FieldWrapper>

            <FieldWrapper
              label="Availability"
              htmlFor="art-availability"
              error={form.formState.errors.availability?.message}
              required
            >
              <StudioSelect id="art-availability" {...form.register('availability')}>
                <option value="needs_confirmation">Pending Confirmation</option>
                <option value="available">Available</option>
                <option value="reserved">Reserved</option>
                <option value="sold">Collected / Sold</option>
                <option value="commission_only">Commission Only</option>
              </StudioSelect>
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper
              label="Medium"
              htmlFor="art-medium"
              error={form.formState.errors.medium?.message}
            >
              <StudioInput
                id="art-medium"
                type="text"
                placeholder="e.g., Fine-line ink on cotton paper"
                {...form.register('medium')}
              />
            </FieldWrapper>

            <FieldWrapper
              label="Dimensions"
              htmlFor="art-dimensions"
              error={form.formState.errors.dimensions?.message}
            >
              <StudioInput
                id="art-dimensions"
                type="text"
                placeholder="e.g., 11 × 14 in (28 × 35.5 cm)"
                {...form.register('dimensions')}
              />
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <FieldWrapper
              label="Price"
              htmlFor="art-price"
              error={form.formState.errors.price?.message}
            >
              <StudioInput
                id="art-price"
                type="number"
                min={0}
                step="1"
                disabled={watchedPriceOnRequest}
                {...form.register('price', { valueAsNumber: true })}
              />
            </FieldWrapper>

            <label className="flex items-center gap-2.5 min-h-[44px] px-3.5 border border-[#704638]/25 bg-[#F7F1E8] rounded-[2px] text-sm cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#A85F48]"
                {...form.register('price_on_request')}
              />
              <span>Price on Request</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldWrapper
              label="Exhibition Frame Style"
              htmlFor="art-frame"
              error={form.formState.errors.frame_style?.message}
            >
              <StudioSelect id="art-frame" {...form.register('frame_style')}>
                {Object.entries(FRAME_STYLE_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </StudioSelect>
            </FieldWrapper>

            <FieldWrapper
              label="Artist Credit"
              htmlFor="art-credit"
              error={form.formState.errors.artist_credit?.message}
            >
              <StudioInput
                id="art-credit"
                type="text"
                placeholder="Confirmed artist signature / studio credit"
                {...form.register('artist_credit')}
              />
            </FieldWrapper>
          </div>

          <FieldWrapper
            label="Accessible Image Description (Alt Text)"
            htmlFor="art-alt"
            hint="Required before publishing; describes the painting clearly for visitors."
            error={form.formState.errors.alt_text?.message}
          >
            <StudioInput
              id="art-alt"
              type="text"
              placeholder="e.g., Red lotus blooms in fine ink over textured charcoal ground"
              {...form.register('alt_text')}
            />
          </FieldWrapper>

          {/* Private Internal Admin Restoration & Catalogue Audit Notes */}
          <div className="p-4 bg-[#E9DCCE]/60 border border-[#704638]/25 rounded-[2px] space-y-4">
            <p className="text-xs uppercase tracking-[0.14em] text-[#A85F48] font-medium">
              Internal Studio Notes (Never visible to visitors)
            </p>

            {existingArtwork?.frame_recommendation && (
              <p className="text-xs text-[#3A281F] bg-[#F7F1E8] p-3 border border-[#704638]/15 rounded-[2px]">
                <strong>Framing Guidance:</strong> {existingArtwork.frame_recommendation}
              </p>
            )}

            {(existingArtwork?.original_filename || existingArtwork?.restored_filename) && (
              <div className="text-xs text-[#704638] space-y-1">
                {existingArtwork.original_filename && (
                  <p>
                    <strong>Catalogue Original Filename:</strong> {existingArtwork.original_filename}
                  </p>
                )}
                {existingArtwork.restored_filename && (
                  <p>
                    <strong>Catalogue Restored Filename:</strong> {existingArtwork.restored_filename}
                  </p>
                )}
              </div>
            )}

            <FieldWrapper
              label="Restoration Notes"
              htmlFor="art-restoration-notes"
              error={form.formState.errors.restoration_notes?.message}
            >
              <StudioTextarea
                id="art-restoration-notes"
                className="min-h-[90px]"
                {...form.register('restoration_notes')}
              />
            </FieldWrapper>
          </div>

          {/* Exhibition Placement & Homepage Ordering */}
          <div className="p-4 bg-[#F7F1E8] border border-[#704638]/20 rounded-[2px] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl text-[#3A281F]">Exhibition Placement</h2>
              {existingArtwork?.homepage_recommended && (
                <span className="text-xs text-[#A85F48]">
                  Catalogue Suggestion: Show on Homepage (Order #
                  {existingArtwork.homepage_recommended_order ?? '—'})
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
              <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#A85F48]"
                  {...form.register('show_on_homepage')}
                />
                <span>Show on Homepage</span>
              </label>

              <FieldWrapper
                label="Featured Display Order"
                htmlFor="art-featured-order"
                hint="Lower numbers appear first on homepage & featured collection (1 = lead work)"
                error={
                  form.formState.errors.featured_order?.message ||
                  form.formState.errors.homepage_order?.message
                }
              >
                <StudioInput
                  id="art-featured-order"
                  type="number"
                  min={0}
                  disabled={!watchedShowHomepage}
                  {...form.register('featured_order', {
                    valueAsNumber: true,
                    onChange: (e) => {
                      const val = Number(e.target.value);
                      form.setValue('homepage_order', Number.isNaN(val) ? 0 : Math.max(0, val));
                    },
                  })}
                />
              </FieldWrapper>

              <FieldWrapper
                label="Gallery Order"
                htmlFor="art-gallery-order"
                error={form.formState.errors.gallery_order?.message}
              >
                <StudioInput
                  id="art-gallery-order"
                  type="number"
                  min={0}
                  {...form.register('gallery_order', { valueAsNumber: true })}
                />
              </FieldWrapper>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <StudioButton
              variant="secondary"
              loading={form.formState.isSubmitting}
              onClick={() => handleSave(false)}
              className="flex-1"
            >
              Save as Draft
            </StudioButton>
            <StudioButton
              variant="primary"
              loading={form.formState.isSubmitting}
              onClick={() => handleSave(true)}
              className="flex-1"
            >
              Publish to Gallery
            </StudioButton>
          </div>
        </form>
      </div>
    </div>
  );
};
