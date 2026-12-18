import React from 'react';
import { ArtworkViewer, type ArtworkViewerProps } from './ArtworkViewer';

export const ArtworkLightbox: React.FC<ArtworkViewerProps> = (props) => (
  <ArtworkViewer {...props} />
);
