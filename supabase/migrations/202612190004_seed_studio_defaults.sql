-- ============================================================================
-- ATELIER NOIRE STUDIO — 0004 NEUTRAL STUDIO COPY DEFAULTS
-- Intentionally does NOT seed fabricated categories or artworks.
-- ============================================================================

INSERT INTO public.site_content (key, value)
VALUES (
  'studio_copy',
  '{
    "hero_eyebrow": "Botanical Exhibition",
    "hero_headline": "Original Floral Studies on Paper & Canvas",
    "hero_subheadline": "An intimate collection of botanical drawings, vibrant blooms, and expressive works crafted by hand in the studio.",
    "about_heading": "Quiet Attention to Every Petal & Line",
    "about_body": "Atelier Noire Studio is an independent art space devoted to floral study, ink linework, and expressive brushwork on archival paper. Each piece is created slowly by hand, preserving the natural texture of the paper and the quiet warmth of botanical observation.",
    "commission_heading": "Commission a Bespoke Floral Work",
    "commission_body": "Whether you envision a botanical study in graphite, fine-line ink, or rich seasonal color tailored to your space, custom commissions begin with a personal studio consultation.",
    "commission_lead_time": "Typical studio completion within 2–4 weeks depending on medium and scale.",
    "contact_heading": "Studio Correspondence",
    "contact_subheading": "Questions about an available work, framing guidance, or private studio enquiries are always welcome.",
    "currency": "INR"
  }'::jsonb
)
ON CONFLICT (key) DO NOTHING;
