import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

type ImageStatus = 'loading' | 'loaded' | 'error';

export interface ProgressiveArtworkImageProps {
  src: string;
  fallbackSrc?: string;
  alt: string;
  width?: number | null;
  height?: number | null;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  sizes?: string;
  className?: string;
}

/** Keeps a warm paper surface visible until the requested artwork has decoded. */
export const ProgressiveArtworkImage: React.FC<ProgressiveArtworkImageProps> = ({
  src,
  fallbackSrc,
  alt,
  width,
  height,
  loading = 'lazy',
  fetchPriority = 'auto',
  sizes,
  className = '',
}) => {
  const [activeSrc, setActiveSrc] = useState(src);
  const [status, setStatus] = useState<ImageStatus>('loading');
  const [usedFallback, setUsedFallback] = useState(false);
  const loadAttempt = useRef(0);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    loadAttempt.current += 1;
    setActiveSrc(src);
    setStatus('loading');
    setUsedFallback(false);
  }, [src, fallbackSrc]);

  useLayoutEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setStatus('loaded');
    }
  }, [activeSrc]);

  const revealDecodedImage = async (event: React.SyntheticEvent<HTMLImageElement>) => {
    const image = event.currentTarget;
    const attempt = loadAttempt.current;
    if (loading !== 'eager' && typeof image.decode === 'function') {
      try {
        await image.decode();
      } catch {
        // Keep loaded image visible even if decode throws on an already-painted frame.
      }
    }
    if (image.isConnected && attempt === loadAttempt.current) setStatus('loaded');
  };

  const handleError = () => {
    if (!usedFallback && fallbackSrc && fallbackSrc !== activeSrc) {
      loadAttempt.current += 1;
      setUsedFallback(true);
      setActiveSrc(fallbackSrc);
      setStatus('loading');
      return;
    }
    setStatus('error');
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#F2E7D8] via-[#F8F1E7] to-[#E9D9C6]">
      {status === 'loading' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center text-[#98785E]/55"
        >
          <span className="absolute inset-3 rounded-sm border border-[#98785E]/10" />
          <ImageIcon className="h-6 w-6" strokeWidth={1.25} />
        </div>
      )}

      {status === 'error' ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center text-[#79563E]">
          <ImageIcon className="h-7 w-7 opacity-65" strokeWidth={1.2} />
          <span className="font-serif text-sm">Artwork preview unavailable</span>
        </div>
      ) : (
        <img
          ref={imgRef}
          src={activeSrc}
          alt={alt}
          width={width ?? undefined}
          height={height ?? undefined}
          loading={loading}
          decoding={loading === 'eager' ? 'sync' : 'async'}
          {...(fetchPriority !== 'auto'
            ? ({ fetchpriority: fetchPriority } as Record<string, string>)
            : {})}
          sizes={sizes}
          onLoad={revealDecodedImage}
          onError={handleError}
          className={`block h-full w-full object-contain select-none ${
            loading === 'eager' ? '' : 'transition-opacity duration-200'
          } ${status === 'loaded' ? 'opacity-100' : 'opacity-0'} ${className}`}
          draggable={false}
        />
      )}
    </div>
  );
};
