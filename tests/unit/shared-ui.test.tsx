import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ARTIST_INSTAGRAM_URL } from '@atelier/shared-types';
import { ArtworkFrame, AtelierLogo, InstagramLink } from '@atelier/shared-ui';

describe('shared-ui brand & museum framing components', () => {
  it('renders the official Atelier Noire Studio logo preserving aspect ratio', () => {
    render(<AtelierLogo size="md" />);
    const img = screen.getByAltText('Atelier Noire Studio');
    expect(img).toHaveAttribute('src', '/brand/atelier-noire-logo.webp');
    expect(img.className).toContain('aspect-[3/1]');
    expect(img.className).toContain('object-contain');
  });

  it('renders ArtworkFrame with object-contain and never crops paintings', () => {
    const { rerender } = render(
      <ArtworkFrame
        src="/test-art.png"
        alt="Botanical Tulip Study"
        frameStyle="classic_espresso"
        imageWidth={1092}
        imageHeight={1441}
      />,
    );
    const img = screen.getByAltText('Botanical Tulip Study');
    expect(img.className).toContain('object-contain');
    expect(img.className).not.toContain('object-cover');

    rerender(
      <ArtworkFrame
        src="/test-art.png"
        alt="Botanical Tulip Study"
        frameStyle="soft_terracotta"
      />,
    );
    expect(screen.getByAltText('Botanical Tulip Study')).toBeInTheDocument();

    rerender(
      <ArtworkFrame
        src="/test-art.png"
        alt="Botanical Tulip Study"
        frameStyle="botanical_sage"
      />,
    );
    expect(screen.getByAltText('Botanical Tulip Study')).toBeInTheDocument();
  });

  it('renders InstagramLink with the official artist Instagram profile URL and SVG icon', () => {
    render(<InstagramLink label="Follow on Instagram" />);
    const link = screen.getByRole('link', { name: /Follow on Instagram/i });
    expect(link).toHaveAttribute('href', ARTIST_INSTAGRAM_URL);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link.querySelector('svg')).not.toBeNull();
  });
});
