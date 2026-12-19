import React from 'react';
import { STUDIO_DECOR_ITEMS } from './decorManifest';
import { StudioDecorPiece } from './StudioDecorPiece';
import type { EdgeDecorationsProps } from './LeftDecorations';

/** Right studio desk & vine props scoped to a given exhibition band. */
export const RightDecorations: React.FC<EdgeDecorationsProps> = ({ band }) => {
  const items = STUDIO_DECOR_ITEMS.filter((item) => item.band === band && item.side === 'right');
  if (items.length === 0) return null;

  return (
    <>
      {items.map((item) => (
        <StudioDecorPiece key={item.id} spec={item} />
      ))}
    </>
  );
};
