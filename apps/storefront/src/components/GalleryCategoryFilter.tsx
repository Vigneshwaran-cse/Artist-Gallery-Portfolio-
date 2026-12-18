import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Search, SlidersHorizontal, X } from 'lucide-react';
import type {
  ArtworkAvailability,
  ArtworkType,
  ArtworkWithDetails,
  Category,
} from '@atelier/shared-types';
import type { ArtworkSortOption } from '@atelier/supabase-client';
import { StudioInput, StudioSelect } from '@atelier/shared-ui';
import { getArtworkImageSrc } from '../lib/supabase';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';
import { AnimatedSection } from './AnimatedSection';

interface CategoryShowcaseCardItem {
  category: Category;
  count: number;
  representative: ArtworkWithDetails | null;
}

interface GalleryCategoryShowcaseProps {
  mode: 'showcase';
  items: CategoryShowcaseCardItem[];
}

interface GalleryCategoryToolbarProps {
  mode: 'toolbar';
  categories: Category[];
  selectedCategoryId: string;
  onSelectCategory: (categoryId: string, slug: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  artworkType: ArtworkType | 'all';
  onArtworkTypeChange: (value: ArtworkType | 'all') => void;
  availability: ArtworkAvailability | 'all';
  onAvailabilityChange: (value: ArtworkAvailability | 'all') => void;
  sort: ArtworkSortOption;
  onSortChange: (value: ArtworkSortOption) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  showFiltersMobile: boolean;
  onToggleMobileFilters: () => void;
  searchInputRef?: React.RefObject<HTMLInputElement>;
}

export type GalleryCategoryFilterProps =
  | GalleryCategoryShowcaseProps
  | GalleryCategoryToolbarProps;

/**
 * Dual-mode category experience:
 * - `'showcase'`: 6-card frosted glass horizontal strip aligned cleanly with target layout
 * - `'toolbar'`: Liquid-glass pill tabs, search input, format/availability/sort filters
 */
export const GalleryCategoryFilter: React.FC<GalleryCategoryFilterProps> = (props) => {
  const { isMobile, prefersReducedMotion } = useResponsiveExhibition();

  if (props.mode === 'showcase') {
    const { items } = props;
    if (items.length === 0) return null;

    return (
      <section className="py-14 sm:py-20 bg-[#EFE1D0]/22 overflow-hidden">
        <div className="studio-container">
          <AnimatedSection
            mode="headline-reveal"
            className="text-center max-w-2xl mx-auto space-y-3 mb-10 sm:mb-12"
          >
            <div className="flex items-center justify-center gap-3">
              <span className="h-px w-8 bg-[#A85F48]/45" aria-hidden="true" />
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#A85F48]">
                An Artful Collection
              </p>
              <span className="h-px w-8 bg-[#A85F48]/45" aria-hidden="true" />
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-medium text-[#3A281F] leading-tight">
              A Creative Journey Through Different Forms of Art.
            </h2>
            <p className="text-sm sm:text-base text-[#54362B] leading-relaxed">
              Explore a collection that moves across animals, characters, portraits, flowers,
              patterns, and peaceful scenes.
            </p>
          </AnimatedSection>

          {/* Horizontal 6-Card Frosted Strip on Desktop matching Reference Composition */}
          <AnimatedSection
            mode="stagger-children"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 xl:gap-5 items-stretch pt-2"
          >
            {items.map(({ category, count, representative }, idx) => {
              const subtleTilt =
                isMobile || prefersReducedMotion
                  ? 0
                  : idx % 2 === 0
                    ? -1.8
                    : 1.8;

              return (
                <motion.div
                  key={category.id}
                  data-exhibition-stagger
                  initial={false}
                  whileHover={
                    isMobile || prefersReducedMotion
                      ? undefined
                      : {
                          y: -9,
                          rotateZ: 0,
                          transition: { type: 'spring', stiffness: 260, damping: 20 },
                        }
                  }
                  style={{ rotate: subtleTilt }}
                  className="perspective-card h-full"
                >
                  <Link
                    to={`/gallery?category=${encodeURIComponent(category.slug)}`}
                    aria-label={`View ${category.name} (${count} works)`}
                    className="group studio-glass rounded-xl p-2.5 sm:p-3 flex flex-col justify-between h-full hover:border-[#A85F48]/50 transition-all shadow-[0_14px_28px_-14px_rgba(58,40,31,0.22)] hover:shadow-[0_24px_40px_-14px_rgba(58,40,31,0.3)]"
                  >
                    {/* Upper Artwork Showcase Image */}
                    {representative ? (
                      <div className="w-full rounded-lg bg-white p-1.5 border border-[#704638]/12 shadow-inner overflow-hidden flex items-center justify-center aspect-[4/4.6]">
                        <img
                          src={getArtworkImageSrc(
                            representative.preview_image_path ||
                              representative.original_image_path,
                          )}
                          alt={representative.alt_text || representative.title}
                          width={representative.image_width ?? undefined}
                          height={representative.image_height ?? undefined}
                          loading="eager"
                          className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                    ) : (
                      <div className="w-full aspect-[4/4.6] bg-[#E9DCCE]/60 border border-[#704638]/15 rounded-lg flex items-center justify-center text-[10px] uppercase tracking-[0.12em] text-[#704638]">
                        Preparing
                      </div>
                    )}

                    {/* Bottom Label & Subtle Arrow Pill */}
                    <div className="pt-3 px-1 pb-0.5 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase tracking-[0.12em] text-[#A85F48] block">
                          {count} {count === 1 ? 'Work' : 'Works'}
                        </span>
                        <h3 className="font-serif text-base sm:text-lg font-medium text-[#3A281F] group-hover:text-[#A85F48] transition-colors leading-snug">
                          {category.name}
                        </h3>
                      </div>

                      <span className="shrink-0 inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#704638]/30 bg-[#F7F1E8]/80 text-[#3A281F] group-hover:bg-[#A85F48] group-hover:text-[#F7F1E8] group-hover:border-[#A85F48] transition-colors">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </AnimatedSection>
        </div>
      </section>
    );
  }

  const {
    categories,
    selectedCategoryId,
    onSelectCategory,
    searchQuery,
    onSearchChange,
    artworkType,
    onArtworkTypeChange,
    availability,
    onAvailabilityChange,
    sort,
    onSortChange,
    hasActiveFilters,
    onResetFilters,
    showFiltersMobile,
    onToggleMobileFilters,
    searchInputRef,
  } = props;

  return (
    <div className="space-y-5">
      {/* Liquid-Glass Category Tabs */}
      {categories.length > 0 && (
        <div
          className="flex items-center gap-2 overflow-x-auto md:overflow-visible md:flex-wrap pb-3 border-b border-[#704638]/15"
          role="tablist"
          aria-label="Gallery categories"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!selectedCategoryId}
            onClick={() => onSelectCategory('', '')}
            className={`relative shrink-0 px-4 py-2 text-[11px] uppercase tracking-[0.12em] rounded-full transition-colors min-h-[38px] ${
              !selectedCategoryId
                ? 'text-[#F7F1E8] font-medium'
                : 'studio-glass text-[#3A281F] hover:text-[#A85F48]'
            }`}
          >
            {!selectedCategoryId && (
              <motion.span
                layoutId="galleryCategoryPill"
                transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                className="absolute inset-0 rounded-full bg-[#3A281F]"
              />
            )}
            <span className="relative z-10">All Works</span>
          </button>

          {categories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectCategory(cat.id, cat.slug)}
                className={`relative shrink-0 px-4 py-2 text-[11px] uppercase tracking-[0.12em] rounded-full transition-colors min-h-[38px] ${
                  active
                    ? 'text-[#F7F1E8] font-medium'
                    : 'studio-glass text-[#3A281F] hover:text-[#A85F48]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="galleryCategoryPill"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#3A281F]"
                  />
                )}
                <span className="relative z-10">{cat.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Search & Filter Row */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative w-full lg:max-w-xs">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#704638]"
            />
            <StudioInput
              ref={searchInputRef}
              aria-label="Search works by title"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search artwork title..."
              className="pl-10 rounded-full"
            />
          </div>

          <div className="flex sm:hidden items-center justify-between gap-2">
            <button
              type="button"
              onClick={onToggleMobileFilters}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 studio-glass text-xs uppercase tracking-[0.12em] text-[#3A281F] rounded-full"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {showFiltersMobile ? 'Hide Filters' : 'Filter & Sort'}
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 px-3.5 py-2.5 text-xs uppercase tracking-[0.1em] text-[#A85F48]"
              >
                <X className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>

          <div className="hidden sm:flex flex-wrap lg:flex-nowrap items-center gap-2.5 shrink-0">
            <StudioSelect
              aria-label="Filter by format"
              value={artworkType}
              onChange={(e) => onArtworkTypeChange(e.target.value as ArtworkType | 'all')}
              className="!w-auto min-w-[140px]"
            >
              <option value="all">All Formats</option>
              <option value="physical">Original Physical</option>
              <option value="digital">Digital Edition</option>
              <option value="both">Physical &amp; Digital</option>
            </StudioSelect>

            <StudioSelect
              aria-label="Filter by availability"
              value={availability}
              onChange={(e) => onAvailabilityChange(e.target.value as ArtworkAvailability | 'all')}
              className="!w-auto min-w-[145px]"
            >
              <option value="all">All Availability</option>
              <option value="available">Available</option>
              <option value="reserved">Reserved</option>
              <option value="sold">Collected</option>
              <option value="commission_only">By Commission</option>
            </StudioSelect>

            <StudioSelect
              aria-label="Sort works"
              value={sort}
              onChange={(e) => onSortChange(e.target.value as ArtworkSortOption)}
              className="!w-auto min-w-[155px]"
            >
              <option value="curated">Curated Order</option>
              <option value="newest">Newest Arrivals</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </StudioSelect>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs uppercase tracking-[0.12em] text-[#A85F48] hover:text-[#704638]"
              >
                <X className="h-3.5 w-3.5" /> Reset
              </button>
            )}
          </div>
        </div>

        {showFiltersMobile && (
          <div className="sm:hidden grid grid-cols-1 gap-3 p-4 studio-glass rounded-xl">
            <StudioSelect
              aria-label="Filter by format"
              value={artworkType}
              onChange={(e) => onArtworkTypeChange(e.target.value as ArtworkType | 'all')}
            >
              <option value="all">All Formats</option>
              <option value="physical">Original Physical</option>
              <option value="digital">Digital Edition</option>
              <option value="both">Physical &amp; Digital</option>
            </StudioSelect>

            <StudioSelect
              aria-label="Filter by availability"
              value={availability}
              onChange={(e) => onAvailabilityChange(e.target.value as ArtworkAvailability | 'all')}
            >
              <option value="all">All Availability</option>
              <option value="available">Available</option>
              <option value="reserved">Reserved</option>
              <option value="sold">Collected</option>
              <option value="commission_only">By Commission</option>
            </StudioSelect>

            <StudioSelect
              aria-label="Sort works"
              value={sort}
              onChange={(e) => onSortChange(e.target.value as ArtworkSortOption)}
            >
              <option value="curated">Curated Order</option>
              <option value="newest">Newest Arrivals</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </StudioSelect>
          </div>
        )}
      </div>
    </div>
  );
};
