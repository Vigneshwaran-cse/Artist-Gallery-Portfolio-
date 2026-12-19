export type DecorSide = 'left' | 'right';
export type DecorBand = 'hero' | 'featured' | 'journey';

export interface StudioDecorSpec {
  id: string;
  filename: string;
  side: DecorSide;
  band: DecorBand;
  /** Exact natural PNG width & height to enforce undistorted aspect ratio */
  natWidth: number;
  natHeight: number;
  /** Normalized proportion from placement_manifest.json (reference 881x1786) */
  manifestRatioW: number;
  /** Positioning inside its section band on desktop (bleeds past viewport edges intentionally) */
  desktopTop?: string;
  desktopBottom?: string;
  desktopLeft?: string;
  desktopRight?: string;
  /** Viewport-proportional width on desktop so objects feel substantial at 1280px, 1440px & 1920px */
  desktopWidth: string;
  /** Optional mobile corner presentation (selectively curated to avoid overlapping UI) */
  mobileVisible?: boolean;
  mobileTop?: string;
  mobileBottom?: string;
  mobileLeft?: string;
  mobileRight?: string;
  mobileWidth?: string;
  /** Scroll parallax amplitude in px (positive/negative subtle offset along scroll) */
  parallaxY: number;
  /** Scroll-triggered entrance origin offsets */
  entranceX: number;
  entranceY: number;
  entranceRotate: number;
  entranceDelay: number;
  zIndex: number;
  /** Botanical organic breeze sway (enabled gently on vines & dried sprigs) */
  breezeAmplitudeDeg?: number;
  breezePeriodSec?: number;
  /** Load eagerly if visible above-the-fold in initial viewport; lazy-load below fold */
  aboveFold?: boolean;
}

/**
 * Environmental studio workspace placement derived from `placement_manifest.json`
 * and the target editorial reference composition.
 *
 * Objects are intentionally oversized and bled 30–50% across left/right viewport edges on desktop
 * so they surround the exhibition like an artist's real physical table while keeping central
 * typography, artwork decks, and filter pills unobstructed across 1024px–1920px.
 */
export const STUDIO_DECOR_ITEMS: StudioDecorSpec[] = [
  // ============================================================================
  // HERO BAND
  // ============================================================================
  {
    id: '09_right_top_hanging_vine',
    filename: '09_right_top_hanging_vine.webp',
    side: 'right',
    band: 'hero',
    natWidth: 820,
    natHeight: 910,
    manifestRatioW: 0.2849,
    desktopTop: '-1.5vw',
    desktopRight: '-3.5vw',
    desktopWidth: 'clamp(260px, 27vw, 520px)',
    mobileVisible: true,
    mobileTop: '-6px',
    mobileRight: '-18px',
    mobileWidth: '150px',
    parallaxY: -26,
    entranceX: 34,
    entranceY: -26,
    entranceRotate: 3,
    entranceDelay: 0.08,
    zIndex: 14,
    breezeAmplitudeDeg: 1.5,
    breezePeriodSec: 7.4,
    aboveFold: true,
  },

  // ============================================================================
  // FEATURED COLLECTION ("A Little World of Art" — Physical Artist Workbench Surround)
  // ============================================================================
  // Left Desk Cluster (01–07)
  {
    id: '01_left_top_dried_flowers',
    filename: '01_left_top_dried_flowers.webp',
    side: 'left',
    band: 'featured',
    natWidth: 700,
    natHeight: 650,
    manifestRatioW: 0.19296,
    desktopTop: '-6.5vw',
    desktopLeft: '-4.2vw',
    desktopWidth: 'clamp(215px, 22vw, 410px)',
    mobileVisible: true,
    mobileTop: '-22px',
    mobileLeft: '-30px',
    mobileWidth: '94px',
    parallaxY: -22,
    entranceX: -40,
    entranceY: -18,
    entranceRotate: -5,
    entranceDelay: 0.04,
    zIndex: 12,
    breezeAmplitudeDeg: 1.3,
    breezePeriodSec: 8.2,
  },
  {
    id: '02_left_binder_clips',
    filename: '02_left_binder_clips.webp',
    side: 'left',
    band: 'featured',
    natWidth: 530,
    natHeight: 542,
    manifestRatioW: 0.13621,
    desktopTop: '6.5%',
    desktopLeft: '0.8vw',
    desktopWidth: 'clamp(112px, 11vw, 200px)',
    mobileVisible: false,
    parallaxY: -30,
    entranceX: -30,
    entranceY: -14,
    entranceRotate: -8,
    entranceDelay: 0.14,
    zIndex: 16,
  },
  {
    id: '03_left_botanical_sketch_parchment',
    filename: '03_left_botanical_sketch_parchment.webp',
    side: 'left',
    band: 'featured',
    natWidth: 600,
    natHeight: 630,
    manifestRatioW: 0.1975,
    desktopTop: '11%',
    desktopLeft: '-5.8vw',
    desktopWidth: 'clamp(225px, 23vw, 420px)',
    mobileVisible: false,
    parallaxY: -14,
    entranceX: -48,
    entranceY: 12,
    entranceRotate: -3.5,
    entranceDelay: 0.09,
    zIndex: 10,
  },
  {
    id: '04_left_brush_jar_and_brushes',
    filename: '04_left_brush_jar_and_brushes.webp',
    side: 'left',
    band: 'featured',
    natWidth: 580,
    natHeight: 650,
    manifestRatioW: 0.18729,
    desktopTop: '29%',
    desktopLeft: '-5.2vw',
    desktopWidth: 'clamp(220px, 22.5vw, 410px)',
    mobileVisible: true,
    mobileBottom: '6px',
    mobileLeft: '-26px',
    mobileWidth: '88px',
    parallaxY: -34,
    entranceX: -46,
    entranceY: 18,
    entranceRotate: -4,
    entranceDelay: 0.18,
    zIndex: 15,
  },
  {
    id: '05_left_lower_dried_flower_sprig',
    filename: '05_left_lower_dried_flower_sprig.webp',
    side: 'left',
    band: 'featured',
    natWidth: 696,
    natHeight: 550,
    manifestRatioW: 0.18161,
    desktopTop: '48%',
    desktopLeft: '-3.5vw',
    desktopWidth: 'clamp(200px, 20vw, 370px)',
    mobileVisible: false,
    parallaxY: -24,
    entranceX: -36,
    entranceY: 14,
    entranceRotate: 4,
    entranceDelay: 0.21,
    zIndex: 14,
    breezeAmplitudeDeg: 1.2,
    breezePeriodSec: 7.8,
  },
  {
    id: '06_left_twine_spool',
    filename: '06_left_twine_spool.webp',
    side: 'left',
    band: 'featured',
    natWidth: 670,
    natHeight: 530,
    manifestRatioW: 0.14188,
    desktopTop: '62%',
    desktopLeft: '-4.8vw',
    desktopWidth: 'clamp(165px, 16.5vw, 300px)',
    mobileVisible: false,
    parallaxY: -30,
    entranceX: -40,
    entranceY: 18,
    entranceRotate: -6,
    entranceDelay: 0.24,
    zIndex: 15,
  },
  {
    id: '07_left_mandala_sketchbook',
    filename: '07_left_mandala_sketchbook.webp',
    side: 'left',
    band: 'featured',
    natWidth: 620,
    natHeight: 610,
    manifestRatioW: 0.20658,
    desktopTop: '72%',
    desktopLeft: '-6.8vw',
    desktopWidth: 'clamp(245px, 24.5vw, 445px)',
    mobileVisible: false,
    parallaxY: -18,
    entranceX: -48,
    entranceY: 22,
    entranceRotate: -4.5,
    entranceDelay: 0.2,
    zIndex: 11,
  },

  // Right Desk Cluster (10–13)
  {
    id: '10_right_paint_tube_and_torn_paper',
    filename: '10_right_paint_tube_and_torn_paper.webp',
    side: 'right',
    band: 'featured',
    natWidth: 670,
    natHeight: 460,
    manifestRatioW: 0.18048,
    desktopTop: '4.5%',
    desktopRight: '-4.2vw',
    desktopWidth: 'clamp(205px, 20.5vw, 380px)',
    mobileVisible: true,
    mobileTop: '215px',
    mobileRight: '-34px',
    mobileWidth: '90px',
    parallaxY: -26,
    entranceX: 42,
    entranceY: -14,
    entranceRotate: 5,
    entranceDelay: 0.08,
    zIndex: 14,
  },
  {
    id: '11_right_paint_palette',
    filename: '11_right_paint_palette.webp',
    side: 'right',
    band: 'featured',
    natWidth: 700,
    natHeight: 560,
    manifestRatioW: 0.2168,
    desktopTop: '20%',
    desktopRight: '-7.5vw',
    desktopWidth: 'clamp(250px, 26vw, 480px)',
    mobileVisible: true,
    mobileBottom: '4px',
    mobileRight: '-34px',
    mobileWidth: '102px',
    parallaxY: -36,
    entranceX: 52,
    entranceY: 14,
    entranceRotate: 4,
    entranceDelay: 0.15,
    zIndex: 13,
  },
  {
    id: '12_right_botanical_leaf_parchment',
    filename: '12_right_botanical_leaf_parchment.webp',
    side: 'right',
    band: 'featured',
    natWidth: 760,
    natHeight: 600,
    manifestRatioW: 0.2395,
    desktopTop: '48%',
    desktopRight: '-5.8vw',
    desktopWidth: 'clamp(235px, 23.5vw, 430px)',
    mobileVisible: false,
    parallaxY: -18,
    entranceX: 46,
    entranceY: 18,
    entranceRotate: 3.5,
    entranceDelay: 0.19,
    zIndex: 11,
  },
  {
    id: '13_right_pencils_sharpener_and_shavings',
    filename: '13_right_pencils_sharpener_and_shavings.webp',
    side: 'right',
    band: 'featured',
    natWidth: 750,
    natHeight: 418,
    manifestRatioW: 0.21112,
    desktopTop: '72%',
    desktopRight: '-4.8vw',
    desktopWidth: 'clamp(230px, 23.5vw, 430px)',
    mobileVisible: false,
    parallaxY: -30,
    entranceX: 44,
    entranceY: 22,
    entranceRotate: 4.5,
    entranceDelay: 0.25,
    zIndex: 14,
  },

  // ============================================================================
  // ARTIST'S JOURNEY SECTION (Bottom Framing Torn Parchment Florals: 08 & 14)
  // ============================================================================
  {
    id: '08_bottom_left_pink_flower_paper',
    filename: '08_bottom_left_pink_flower_paper.webp',
    side: 'left',
    band: 'journey',
    natWidth: 768,
    natHeight: 580,
    manifestRatioW: 0.3235,
    desktopBottom: '-1vw',
    desktopLeft: '-4.5vw',
    desktopWidth: 'clamp(270px, 29vw, 540px)',
    mobileVisible: true,
    mobileBottom: '-4px',
    mobileLeft: '-22px',
    mobileWidth: '162px',
    parallaxY: -16,
    entranceX: -46,
    entranceY: 28,
    entranceRotate: -2.5,
    entranceDelay: 0.1,
    zIndex: 11,
  },
  {
    id: '14_bottom_right_pink_paper_botanical',
    filename: '14_bottom_right_pink_paper_botanical.webp',
    side: 'right',
    band: 'journey',
    natWidth: 720,
    natHeight: 458,
    manifestRatioW: 0.23383,
    desktopBottom: '-1vw',
    desktopRight: '-4.2vw',
    desktopWidth: 'clamp(255px, 27vw, 500px)',
    mobileVisible: true,
    mobileBottom: '-4px',
    mobileRight: '-22px',
    mobileWidth: '156px',
    parallaxY: -20,
    entranceX: 46,
    entranceY: 28,
    entranceRotate: 2.5,
    entranceDelay: 0.14,
    zIndex: 11,
  },
];
