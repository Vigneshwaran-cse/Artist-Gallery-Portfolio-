import React from 'react';
import type { DecorBand } from './decorManifest';
import { LeftDecorations } from './LeftDecorations';
import { RightDecorations } from './RightDecorations';

export interface DecorativeCanvasProps {
  band: DecorBand;
}

/**
 * Unified studio decorative layer compositing `LeftDecorations` and `RightDecorations`
 * behind foreground exhibition content (`z-10`, `pointer-events: none`), allowing organic
 * vertical transition overlap while strictly clipping horizontal edge overflow.
 */
export const DecorativeCanvas: React.FC<DecorativeCanvasProps> = ({ band }) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-x-clip overflow-y-visible z-10"
    >
      <LeftDecorations band={band} />
      <RightDecorations band={band} />
    </div>
  );
};
