import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BotanicalDivider, InstagramLink } from '@atelier/shared-ui';
import { useStudioCopy } from '../hooks/useStudioQueries';

export const AboutPage: React.FC = () => {
  const { data: studioCopy } = useStudioCopy();

  return (
    <div className="bg-[#EFE1D0]/35 py-12 sm:py-20">
      <div className="studio-container">
        <div className="max-w-4xl mx-auto space-y-12">
          <header className="space-y-4 text-center">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A85F48]">
              About the Studio
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium text-[#3A281F]">
              {studioCopy?.about_heading ?? 'A creative mind behind every creation.'}
            </h1>
            <BotanicalDivider className="pt-2" />
          </header>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
            <div className="md:col-span-6">
              <div className="border-[6px] border-[#704638] bg-[#F3EBDD] p-3 shadow-[0_18px_36px_-16px_rgba(58,40,31,0.22)] rounded-[2px]">
                <img
                  src="/brand/floral-mood-reference.webp"
                  alt="Studio worktable with paints, brushes, and handmade drawing at Atelier Noire"
                  className="w-full h-auto object-contain block"
                />
              </div>
              <p className="mt-2.5 text-[11px] uppercase tracking-[0.14em] text-[#704638]">
                Inside the Studio
              </p>
            </div>

            <div className="md:col-span-6 space-y-5">
              <p className="text-base text-[#3A281F]/90 leading-relaxed whitespace-pre-line">
                {studioCopy?.about_body}
              </p>
              <p className="text-sm text-[#704638] leading-relaxed">
                Every piece keeps its full uncropped paper edges and natural feel, presented cleanly
                so each line and colour can be enjoyed up close.
              </p>
              <div className="pt-1">
                <InstagramLink
                  variant="editorial"
                  label="Follow @atelier_noire.studio on Instagram"
                  className="text-sm font-medium"
                />
              </div>
            </div>
          </div>

          <div className="bg-[#F3EBDD] border border-[#704638]/20 p-6 sm:p-10 rounded-[2px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-serif text-2xl sm:text-3xl text-[#3A281F]">
                Found something you love, or dreaming up something personal?
              </h2>
              <p className="text-sm text-[#704638]">
                Explore finished drawings and paintings in the gallery or ask for a custom artwork
                made just for you.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/gallery"
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#A85F48] text-[#F7F1E8] hover:bg-[#704638] text-xs uppercase tracking-[0.14em] rounded-[2px] transition-colors"
              >
                Explore the Gallery <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/commissions"
                className="inline-flex items-center px-5 py-3 border border-[#704638]/40 text-[#3A281F] hover:bg-[#E9DCCE] text-xs uppercase tracking-[0.14em] rounded-[2px] transition-colors"
              >
                Request Custom Artwork
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
