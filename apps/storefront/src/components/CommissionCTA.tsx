import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { AnimatedSection } from './AnimatedSection';
import { MagneticButton } from './MagneticButton';

const CUSTOM_ARTWORK_IDEAS = [
  'Pencil Portraits',
  'Favourite Characters',
  'Animal Drawings',
  'Beautiful Moments',
  'Personalised Gifts',
  'Handmade Art',
];

interface CommissionCTAProps {
  heading?: string;
  body?: string;
}

/**
 * Custom commission invitation pairing dark forest depth with tactile atelier table atmosphere.
 */
export const CommissionCTA: React.FC<CommissionCTAProps> = ({
  heading = 'Have something special in mind?',
  body = "A portrait of someone you love, a favourite character or an idea you've always wanted to see come to life. Let's turn your imagination into something beautiful.",
}) => {
  return (
    <section className="relative py-10 sm:py-20 lg:py-24 bg-[#28382D] text-[#F7F1E8] overflow-hidden">
      {/* Subtle warm radial lighting inside forest space */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(216,182,165,0.14),transparent_55%)]"
      />

      <div className="studio-container relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-12 items-center">
          {/* Atelier Table Mood Frame (Desktop only — avoids repeating the studio table photo back-to-back below About on mobile) */}
          <AnimatedSection mode="gentle-rise" className="hidden lg:block lg:col-span-5">
            <div className="border-[5px] sm:border-[6px] border-[#704638] bg-[#F7F1E8] p-2 sm:p-3 rounded-[4px] shadow-[0_24px_48px_-14px_rgba(12,18,14,0.6)]">
              <img
                src="/brand/floral-mood-reference.webp"
                alt="Hand-painted studio worktable with natural light and brushes at Atelier Noire"
                loading="lazy"
                className="w-full h-auto object-contain block"
              />
            </div>
          </AnimatedSection>

          {/* Copy + Glass Option Chips + Magnetic CTA */}
          <AnimatedSection mode="headline-reveal" className="lg:col-span-7 space-y-4 sm:space-y-6">
            <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#D8B6A5]">
              <Sparkles className="h-3.5 w-3.5" /> Custom Artwork
            </span>

            <h2 className="font-serif text-[clamp(1.8rem,7vw,2.35rem)] sm:text-5xl font-medium text-[#F7F1E8] leading-tight">
              {heading}
            </h2>

            <p className="text-sm sm:text-base text-[#E9DCCE]/90 leading-relaxed max-w-2xl whitespace-pre-line">
              {body}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1 max-w-2xl">
              {CUSTOM_ARTWORK_IDEAS.map((item) => (
                <div
                  key={item}
                  className="studio-glass-dark px-3.5 py-2.5 rounded-lg text-xs sm:text-sm text-[#F7F1E8]"
                >
                  {item}
                </div>
              ))}
            </div>

            <div className="pt-2">
              <MagneticButton to="/commissions" variant="primary">
                Request Your Custom Artwork <ArrowRight className="h-4 w-4" />
              </MagneticButton>
            </div>
          </AnimatedSection>
        </div>
      </div>
    </section>
  );
};
