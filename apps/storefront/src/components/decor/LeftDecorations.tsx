import React from 'react';
import { STUDIO_DECOR_ITEMS, type DecorBand } from './decorManifest';
import { StudioDecorPiece } from './StudioDecorPiece';

export interface EdgeDecorationsProps {
  band: DecorBand;
}

/** Left studio desk & botanical props scoped to a given exhibition band. */
export const LeftDecorations: React.FC<EdgeDecorationsProps> = ({ band }) => {
  const items = STUDIO_DECOR_ITEMS.filter((item) => item.band === band && item.side === 'left');
  if (items.length === 0) return null;

  return (
    <>
      {items.map((item) => (
        <StudioDecorPiece key={item.id} spec={item} />
      ))}
    </>
  );
};
