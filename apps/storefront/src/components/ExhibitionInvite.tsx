import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import type { ArtworkWithDetails } from '@atelier/shared-types';
import { getArtworkThumbnailSrc } from '../lib/supabase';
import { useGraphicsTier } from '../hooks/useGraphicsTier';

const Wall: React.FC<{ works: ArtworkWithDetails[]; side: 'left' | 'right' }> = ({ works, side }) => (
  <div className={`flex flex-col gap-4 ${side === 'left' ? 'items-end' : 'items-start'}`} style={{ transformStyle: 'preserve-3d' }}>
    {works.map((w, i) => (
      <div
        key={w.id}
        className="border-[5px] border-[#3A281F] bg-[#F7F1E8] p-1.5 shadow-[0_18px_30px_-14px_rgba(58,40,31,0.55)]"
        style={{ width: `${150 - i * 28}px`, transform: `translateZ(${i * 18}px)` }}
      >
        <img src={getArtworkThumbnailSrc(w.preview_image_path || w.original_image_path)} alt="" aria-hidden="true" loading="lazy" className="block h-auto w-full object-contain" />
      </div>
    ))}
  </div>
);

/**
 * The doorway to the 3D walk-through: a tilted CSS corridor of frames that follows the pointer,
 * inviting visitors to step inside the exhibition.
 */
export const ExhibitionInvite: React.FC<{ artworks: ArtworkWithDetails[] }> = ({ artworks }) => {
  const reduce = useReducedMotion();
  const tier = useGraphicsTier();
  const ref = useRef<HTMLDivElement | null>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 70, damping: 16 });
  const sy = useSpring(my, { stiffness: 70, damping: 16 });
  const rotY = useTransform(sx, [-1, 1], [-9, 9]);
  const rotX = useTransform(sy, [-1, 1], [5, -5]);
  const left = artworks.filter((_, i) => i % 2 === 0).slice(0, 3);
  const right = artworks.filter((_, i) => i % 2 === 1).slice(0, 3);
  if (tier === 'none' || artworks.length < 2) return null;

  return (
    <section className="relative overflow-hidden bg-[#2a1b14] py-14 sm:py-24" aria-labelledby="exhibition-invite-title">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_45%,rgba(255,206,150,0.34)_0%,rgba(168,95,72,0.12)_45%,transparent_75%)]" />
      <div className="studio-container relative grid items-center gap-10 lg:grid-cols-2">
        <div className="space-y-4 text-center lg:text-left">
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#D8B6A5]">A new way to see the work</p>
          <h2 id="exhibition-invite-title" className="font-serif text-[clamp(2.1rem,7vw,4rem)] leading-[1.02] text-[#F7F1E8]">
            Walk through the <em className="text-[#E7A58F]">exhibition</em>
          </h2>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-[#E9DCCE]/85 sm:text-base lg:mx-0">
            Step into a sunlit gallery with a room for every kind of art. Wander the hall, stop in front of a painting, and ask to bring it home.
          </p>
          <div className="pt-2">
            <Link
              to="/exhibition"
              className="group inline-flex min-h-[52px] items-center gap-3 rounded-full bg-[#F7F1E8] px-8 text-[12px] uppercase tracking-[0.18em] text-[#3A281F] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.6)] transition-all hover:-translate-y-0.5 hover:bg-[#E9DCCE]"
            >
              Enter the Exhibition <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        <div
          ref={ref}
          className="relative mx-auto h-[360px] w-full max-w-[560px] sm:h-[460px] [perspective:1100px]"
          onPointerMove={(e) => {
            if (reduce) return;
            const r = e.currentTarget.getBoundingClientRect();
            mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
            my.set(((e.clientY - r.top) / r.height) * 2 - 1);
          }}
          onPointerLeave={() => {
            mx.set(0);
            my.set(0);
          }}
        >
          <motion.div className="absolute inset-0 flex items-center justify-center gap-3" style={{ transformStyle: 'preserve-3d', rotateY: reduce ? 0 : rotY, rotateX: reduce ? 0 : rotX }}>
            <div className="flex-1" style={{ transform: 'rotateY(34deg) translateZ(-30px)', transformStyle: 'preserve-3d' }}>
              <Wall works={left} side="left" />
            </div>
            <div aria-hidden="true" className="h-[78%] w-[26%] rounded-t-[999px] bg-gradient-to-b from-[#ffd9a8] via-[#f3b98a] to-[#a85f48]/70 shadow-[0_0_70px_10px_rgba(255,190,130,0.45)]" style={{ transform: 'translateZ(-140px)' }} />
            <div className="flex-1" style={{ transform: 'rotateY(-34deg) translateZ(-30px)', transformStyle: 'preserve-3d' }}>
              <Wall works={right} side="right" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
