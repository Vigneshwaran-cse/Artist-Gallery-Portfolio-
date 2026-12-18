import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ArtworkFrame, AtelierLogo } from '@atelier/shared-ui';

describe('shared-ui brand & museum framing components', () => {
  it('renders the official Atelier Noire Studio logo preserving aspect ratio', () => {
    render(<AtelierLogo size="md" />);
    const img = screen.getByAltText('Atelier Noire Studio');
    expect(img).toHaveAttribute('src', '/brand/atelier-noire-logo.png');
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
});
