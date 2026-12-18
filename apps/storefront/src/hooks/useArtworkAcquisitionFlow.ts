import { useState } from 'react';
import type { ArtworkWithDetails } from '@atelier/shared-types';
import { useStudioAuth } from '../context/StudioAuthContext';

export function useArtworkAcquisitionFlow() {
  const { isAuthenticated } = useStudioAuth();
  const [lightboxArtwork, setLightboxArtwork] = useState<ArtworkWithDetails | null>(null);
  const [orderArtwork, setOrderArtwork] = useState<ArtworkWithDetails | null>(null);
  const [authGateArtwork, setAuthGateArtwork] = useState<ArtworkWithDetails | null>(null);

  const openLightbox = (artwork: ArtworkWithDetails) => {
    setLightboxArtwork(artwork);
  };

  const closeLightbox = () => {
    setLightboxArtwork(null);
  };

  const initiateOrderRequest = (artwork: ArtworkWithDetails) => {
    setLightboxArtwork(null);
    if (isAuthenticated) {
      setOrderArtwork(artwork);
    } else {
      setAuthGateArtwork(artwork);
    }
  };

  const handleAuthGateSuccess = () => {
    const preserved = authGateArtwork;
    setAuthGateArtwork(null);
    if (preserved) {
      setOrderArtwork(preserved);
    }
  };

  return {
    lightboxArtwork,
    orderArtwork,
    authGateArtwork,
    openLightbox,
    closeLightbox,
    initiateOrderRequest,
    closeOrderModal: () => setOrderArtwork(null),
    closeAuthGate: () => setAuthGateArtwork(null),
    handleAuthGateSuccess,
  };
}
