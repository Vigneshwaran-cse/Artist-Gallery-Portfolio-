import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatArtworkPrice } from '@atelier/shared-types';
import { AvailabilityBadge } from '@atelier/shared-ui';
import { AuthGateDialog } from '../components/AuthGateDialog';
import { OrderRequestModal } from '../components/OrderRequestModal';
import { useArtworkAcquisitionFlow } from '../hooks/useArtworkAcquisitionFlow';
import { useGraphicsTier } from '../hooks/useGraphicsTier';
import { useResponsiveExhibition } from '../hooks/useResponsiveExhibition';
import { useActiveCategories, usePublishedArtworks, useStudioCopy } from '../hooks/useStudioQueries';
import { buildHallLayout } from '../three/layout';
import type { NavState } from '../three/ExhibitionCanvas';

const ExhibitionCanvas = lazy(() => import('../three/ExhibitionCanvas'));
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

const Fallback: React.FC = () => (
  <div className="min-h-screen bg-[#F5E6D2] flex flex-col items-center justify-center gap-5 px-6 text-center">
    <h1 className="font-serif text-4xl text-[#2B1C14]">The walk-through needs a little more power</h1>
    <p className="max-w-md text-sm text-[#704638] leading-relaxed">
      This device can’t show the 3D exhibition. The full collection is just as lovely in the classic gallery.
    </p>
    <Link to="/gallery" className="px-7 py-3 rounded-full bg-[#A85F48] text-[#F7F1E8] text-xs uppercase tracking-[0.16em]">
      Open the Gallery
    </Link>
  </div>
);

export const ExhibitionPage: React.FC = () => {
  const tier = useGraphicsTier();
  const { prefersReducedMotion: reduced } = useResponsiveExhibition();
  const [params] = useSearchParams();
  const { data: copy } = useStudioCopy();
  const { data: categories = [] } = useActiveCategories();
  const { data: artworks = [], isLoading } = usePublishedArtworks({ sort: 'curated' });
  const flow = useArtworkAcquisitionFlow();
  const currency = copy?.currency ?? 'INR';

  const layout = useMemo(() => buildHallLayout(artworks, categories), [artworks, categories]);
  const nav = useRef<NavState>({ cur: -4.2, target: 0.4, px: 0, py: 0, focus: null });
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const [roomIndex, setRoomIndex] = useState(0);
  const [loaded, setLoaded] = useState({ done: 0, total: 1 });
  const [veilGone, setVeilGone] = useState(false);
  const [hintVisible, setHintVisible] = useState(true);
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 900);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const surface = useRef<HTMLDivElement | null>(null);
  const wheelLock = useRef(0);

  useEffect(() => {
    const on = () => setWide(window.innerWidth >= 900);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  const maxD = Math.max(1, layout.length - 1.2);
  const clampD = useCallback((d: number) => Math.min(maxD, Math.max(0.4, d)), [maxD]);
  const touched = () => setHintVisible(false);

  const focusWork = useCallback(
    (i: number | null) => {
      nav.current.focus = i;
      setFocusIndex(i);
      if (i !== null) {
        const w = layout.works[i];
        if (w) nav.current.target = clampD(w.d);
      }
    },
    [layout, clampD],
  );

  const jumpToRoom = useCallback(
    (i: number) => {
      const room = layout.rooms[i];
      if (!room) return;
      focusWork(null);
      nav.current.target = clampD(room.d0 + 1.6);
      touched();
    },
    [layout, focusWork, clampD],
  );

  const stepWork = useCallback(
    (delta: number) => {
      if (layout.works.length === 0) return;
      const from = nav.current.focus ?? layout.works.findIndex((w) => w.d >= nav.current.cur - 1.2);
      const next = Math.min(layout.works.length - 1, Math.max(0, (from < 0 ? 0 : from) + delta));
      focusWork(next);
    },
    [layout, focusWork],
  );

  // deep links: /exhibition?room=slug or ?work=slug
  const deepLinked = useRef(false);
  useEffect(() => {
    if (deepLinked.current || layout.works.length === 0) return;
    deepLinked.current = true;
    const work = params.get('work');
    const room = params.get('room');
    if (work) {
      const idx = layout.works.findIndex((w) => w.artwork.slug === work);
      if (idx >= 0) {
        nav.current.cur = Math.max(0, layout.works[idx]!.d - 3);
        focusWork(idx);
      }
    } else if (room) {
      const idx = layout.rooms.findIndex((r) => r.slug === room);
      if (idx >= 0) {
        nav.current.cur = Math.max(0, layout.rooms[idx]!.d0 - 2);
        jumpToRoom(idx);
      }
    }
  }, [layout, params, focusWork, jumpToRoom]);

  // input: wheel, drag/swipe, keyboard, pointer parallax
  useEffect(() => {
    const el = surface.current;
    if (!el) return undefined;
    let dragging = false;
    let lastY = 0;
    let lastX = 0;
    let moved = 0;

    const inUi = (e: Event) => (e.target as HTMLElement | null)?.closest('[data-ui]') !== null;
    const onWheel = (e: WheelEvent) => {
      if (inUi(e)) return; // let the detail card scroll normally
      e.preventDefault();
      touched();
      if (nav.current.focus !== null) {
        const now = performance.now();
        if (Math.abs(e.deltaY) > 25 && now - wheelLock.current > 650) {
          wheelLock.current = now;
          stepWork(e.deltaY > 0 ? 1 : -1);
        }
        return;
      }
      nav.current.target = clampD(nav.current.target + e.deltaY * 0.011);
    };
    const onDown = (e: PointerEvent) => {
      if (inUi(e)) return;
      dragging = true;
      moved = 0;
      lastY = e.clientY;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      nav.current.px = ((e.clientX - r.left) / r.width) * 2 - 1;
      nav.current.py = ((e.clientY - r.top) / r.height) * 2 - 1;
      if (!dragging) return;
      const dy = e.clientY - lastY;
      const dx = e.clientX - lastX;
      lastY = e.clientY;
      lastX = e.clientX;
      moved += Math.abs(dy) + Math.abs(dx);
      if (moved > 10) touched();
      if (nav.current.focus === null) {
        // dragging up or sideways walks forward (like pulling the hall toward you)
        const travel = -(Math.abs(dy) >= Math.abs(dx) ? dy : dx) * 0.022;
        nav.current.target = clampD(nav.current.target + travel);
      }
    };
    const onUp = () => {
      dragging = false;
    };
    const onKey = (e: KeyboardEvent) => {
      touched();
      const focused = nav.current.focus !== null;
      if (e.key === 'Escape') focusWork(null);
      else if (e.key === 'ArrowRight' || e.key === 'd') stepWork(1);
      else if (e.key === 'ArrowLeft' || e.key === 'a') stepWork(-1);
      else if (!focused && (e.key === 'ArrowUp' || e.key === 'w')) nav.current.target = clampD(nav.current.target + 1.4);
      else if (!focused && (e.key === 'ArrowDown' || e.key === 's')) nav.current.target = clampD(nav.current.target - 1.4);
      else if (!focused && (e.key === ' ' || e.key === 'PageDown')) {
        e.preventDefault();
        nav.current.target = clampD(nav.current.target + 6);
      } else if (!focused && e.key === 'PageUp') nav.current.target = clampD(nav.current.target - 6);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKey);
    };
  }, [clampD, focusWork, stepWork]);

  // progress bar driven directly from the mutable nav state (no React re-render per frame)
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      if (progressRef.current) {
        const p = Math.min(1, Math.max(0, nav.current.cur / maxD));
        progressRef.current.style.transform = `scaleX(${p})`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [maxD]);

  useEffect(() => {
    document.title = 'The Exhibition — Atelier Noire Studio';
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // never leave visitors staring at a veil: lift it once most images are hung (or after 6 s)
  useEffect(() => {
    if (loaded.done >= Math.min(loaded.total, 8)) setVeilGone(true);
  }, [loaded]);
  useEffect(() => {
    const t = window.setTimeout(() => setVeilGone(true), 6000);
    return () => window.clearTimeout(t);
  }, []);

  const onProgress = useCallback((done: number, total: number) => setLoaded({ done, total }), []);
  const room = layout.rooms[roomIndex];
  const work = focusIndex !== null ? layout.works[focusIndex] : undefined;

  if (tier === 'none') return <Fallback />;

  return (
    <div className="fixed inset-0 z-[60] bg-[#efe0cd] text-[#2B1C14] overflow-hidden" ref={surface}>
      {layout.works.length > 0 && (
        <div className="absolute inset-0" style={{ touchAction: 'none' }}>
        <Suspense fallback={null}>
          <ExhibitionCanvas
            layout={layout}
            nav={nav.current}
            focusIndex={focusIndex}
            tier={tier}
            reduced={reduced}
            wide={wide}
            onRoomChange={setRoomIndex}
            onProgress={onProgress}
            onSelect={(i) => {
              touched();
              focusWork(i);
            }}
          />
        </Suspense>
        </div>
      )}

      {/* soft vignette keeps the UI legible over bright walls */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_45%,transparent_55%,rgba(58,40,31,0.28)_100%)]" />

      {/* top bar */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 sm:p-5 pointer-events-none" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
        <Link to="/" data-ui className="pointer-events-auto studio-glass inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-[11px] uppercase tracking-[0.16em] text-[#3A281F]">
          <ArrowLeft className="h-3.5 w-3.5" /> Leave
        </Link>
        <img src="/brand/atelier-noire-logo.webp" alt="Atelier Noire Studio" className="hidden sm:block h-12 w-auto mix-blend-multiply opacity-90" />
        <Link to="/gallery" data-ui className="pointer-events-auto studio-glass inline-flex min-h-[44px] items-center rounded-full px-4 text-[11px] uppercase tracking-[0.16em] text-[#3A281F]">
          Grid view
        </Link>
      </div>

      {/* room title */}
      <AnimatePresence mode="wait">
        {room && !work && veilGone && (
          <motion.div key={room.id} className="pointer-events-none absolute left-0 right-0 top-[18%] z-10 px-6 text-center" initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
            <p className="text-[11px] uppercase tracking-[0.3em] text-[#A85F48]">Room {ROMAN[roomIndex] ?? roomIndex + 1}</p>
            <h1 className="mt-1 font-serif text-[clamp(2rem,6vw,3.6rem)] leading-none text-[#2B1C14] drop-shadow-[0_1px_0_rgba(255,255,255,0.5)]">{room.name}</h1>
            <p className="mt-2 text-xs tracking-[0.18em] text-[#704638]">{room.works.length} {room.works.length === 1 ? 'work' : 'works'}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* detail card */}
      <AnimatePresence>
        {work && (
          <motion.aside
            key={work.artwork.id}
            className="absolute z-30 studio-glass bottom-0 inset-x-0 max-h-[46vh] overflow-y-auto rounded-t-2xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] min-[900px]:inset-x-auto min-[900px]:bottom-auto min-[900px]:right-8 min-[900px]:top-[14vh] min-[900px]:max-h-[72vh] min-[900px]:w-[360px] min-[900px]:rounded-2xl min-[900px]:p-7"
            initial={wide ? { opacity: 0, x: 40 } : { opacity: 0, y: 60 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={wide ? { opacity: 0, x: 40 } : { opacity: 0, y: 60 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            data-ui
            style={{ touchAction: 'pan-y' }}
          >
            <button type="button" aria-label="Back to the hall" onClick={() => focusWork(null)} className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#3A281F]/10">
              <X className="h-4 w-4" />
            </button>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A85F48]">{work.artwork.category?.name ?? room?.name}</p>
            <h2 className="mt-1 pr-8 font-serif text-3xl sm:text-4xl leading-tight text-[#2B1C14]">{work.artwork.title}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <AvailabilityBadge availability={work.artwork.availability} />
              <span className="text-sm text-[#704638]">{formatArtworkPrice(work.artwork.price, work.artwork.price_on_request, currency)}</span>
            </div>
            {work.artwork.description && <p className="mt-3 text-sm leading-relaxed text-[#3A281F]/90">{work.artwork.description}</p>}
            <p className="mt-2 text-xs text-[#704638]">{[work.artwork.medium, work.artwork.dimensions].filter(Boolean).join(' · ')}</p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={work.artwork.availability === 'sold'}
                onClick={() => flow.initiateOrderRequest(work.artwork)}
                className="min-h-[46px] rounded-full bg-[#A85F48] px-6 text-[11px] uppercase tracking-[0.16em] text-[#F7F1E8] transition-colors hover:bg-[#8f4e3a] disabled:opacity-50"
              >
                {work.artwork.availability === 'sold' ? 'Sold' : 'Enquire to Purchase'}
              </button>
              <Link to={`/artwork/${work.artwork.slug}`} className="inline-flex min-h-[46px] items-center rounded-full border border-[#3A281F]/40 px-5 text-[11px] uppercase tracking-[0.16em] text-[#3A281F] hover:bg-[#3A281F] hover:text-[#F7F1E8]">
                Details
              </Link>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-[#704638]/15 pt-3 text-xs text-[#704638]">
              <button type="button" onClick={() => stepWork(-1)} disabled={work.index === 0} className="inline-flex min-h-[40px] items-center gap-1 disabled:opacity-30"><ChevronLeft className="h-4 w-4" />Previous</button>
              <span>{work.index + 1} / {layout.works.length}</span>
              <button type="button" onClick={() => stepWork(1)} disabled={work.index === layout.works.length - 1} className="inline-flex min-h-[40px] items-center gap-1 disabled:opacity-30">Next<ChevronRight className="h-4 w-4" /></button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* bottom: rooms + progress */}
      {!work && (
        <div className="absolute inset-x-0 bottom-0 z-20 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6" data-ui>
          <AnimatePresence>
            {hintVisible && veilGone && (
              <motion.p className="mb-3 text-center text-[11px] uppercase tracking-[0.22em] text-[#704638]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 1.2 }}>
                {wide ? 'Scroll to walk · click a painting to step closer' : 'Swipe to walk · tap a painting'}
              </motion.p>
            )}
          </AnimatePresence>
          <div className="mx-auto max-w-3xl overflow-x-auto pb-2 [scrollbar-width:none]">
            <div className="mx-auto flex w-max items-center gap-2 px-1">
              {layout.rooms.map((r, i) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => jumpToRoom(i)}
                  aria-current={i === roomIndex}
                  className={`shrink-0 min-h-[40px] rounded-full px-4 text-[11px] uppercase tracking-[0.12em] transition-colors ${i === roomIndex ? 'bg-[#3A281F] text-[#F7F1E8]' : 'studio-glass text-[#3A281F] hover:text-[#A85F48]'}`}
                >
                  {r.name}
                </button>
              ))}
            </div>
          </div>
          <div className="mx-auto mt-1 h-[3px] max-w-3xl overflow-hidden rounded-full bg-[#704638]/15">
            <div ref={progressRef} className="h-full origin-left bg-[#A85F48]" style={{ transform: 'scaleX(0)' }} />
          </div>
        </div>
      )}

      {/* loading veil */}
      <AnimatePresence>
        {(!veilGone || isLoading) && (
          <motion.div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-5 bg-[#F5E6D2]" exit={{ opacity: 0 }} transition={{ duration: 0.9 }}>
            <img src="/brand/atelier-noire-logo.webp" alt="Atelier Noire Studio" className="h-24 w-auto mix-blend-multiply sm:h-32" />
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#704638]">Hanging the exhibition</p>
            <div className="h-[3px] w-44 overflow-hidden rounded-full bg-[#704638]/15">
              <div className="h-full bg-[#A85F48] transition-[width] duration-500" style={{ width: `${Math.round((loaded.done / Math.max(1, loaded.total)) * 100)}%` }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AuthGateDialog open={Boolean(flow.authGateArtwork)} artwork={flow.authGateArtwork} onClose={flow.closeAuthGate} onAuthenticated={flow.handleAuthGateSuccess} />
      <OrderRequestModal open={Boolean(flow.orderArtwork)} artwork={flow.orderArtwork} currency={currency} onClose={flow.closeOrderModal} />
    </div>
  );
};
