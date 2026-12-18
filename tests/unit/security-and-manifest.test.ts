import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ArtworkImportManifest } from '@atelier/shared-types';

const ROOT = process.cwd();

describe('initial artwork manifest, SQL security, and editorial language integrity', () => {
  it('catalogs all 25 original artwork PNGs as unpublished drafts without fabricated metadata', () => {
    const manifestPath = path.join(ROOT, 'assets', 'initial-artworks', 'manifest.json');
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as ArtworkImportManifest;
    expect(manifest.items.length).toBe(25);

    for (const item of manifest.items) {
      const fullPath = path.join(ROOT, item.sourcePath);
      expect(fs.existsSync(fullPath)).toBe(true);
      expect(item.sourceHash).toMatch(/^[a-f0-9]{64}$/);
      expect(item.width).toBeGreaterThan(0);
      expect(item.height).toBeGreaterThan(0);
      expect(item.title).toBeNull();
      expect(item.price).toBeNull();
      expect(item.description).toBeNull();
      expect(item.isPublished).toBe(false);
    }
  });

  it('enables RLS on every protected table and enforces role-checking helpers in SQL migrations', () => {
    const rlsSql = fs.readFileSync(
      path.join(ROOT, 'supabase', 'migrations', '202612190002_rls_and_security.sql'),
      'utf8',
    );

    const requiredTables = [
      'profiles',
      'user_roles',
      'categories',
      'artworks',
      'artwork_images',
      'order_requests',
      'commission_requests',
      'contact_enquiries',
      'site_content',
    ];

    for (const table of requiredTables) {
      expect(rlsSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`);
    }

    expect(rlsSql).toContain('CREATE OR REPLACE FUNCTION public.is_artist_admin()');
    expect(rlsSql).toContain('REVOKE SELECT ON public.order_requests FROM anon, authenticated');
    expect(rlsSql).toContain('REVOKE SELECT ON public.commission_requests FROM anon, authenticated');

    const catSql = fs.readFileSync(
      path.join(ROOT, 'supabase', 'migrations', '202612190005_catalogue_metadata_and_image_roles.sql'),
      'utf8',
    );
    expect(catSql).toContain('REVOKE SELECT ON public.artworks FROM anon, authenticated');
    expect(catSql).toContain('chk_published_artwork_ready');
    expect(catSql).toContain('chk_homepage_requires_published');
    expect(catSql).toContain('admin_list_artworks');
    expect(catSql).toContain('admin_bulk_update_artworks');
  });

  it('produces an exact 25/28 verified matching audit report with 0 unmatched or duplicate files in Arts/', () => {
    const reportPath = path.join(ROOT, 'data', 'artwork_matching_report.json');
    expect(fs.existsSync(reportPath)).toBe(true);
    const report = JSON.parse(fs.readFileSync(reportPath, 'utf8')) as {
      total_catalogue_entries: number;
      total_image_files_in_arts: number;
      matched_artwork_entries: number;
      missing_artwork_entries: number;
      unmatched_images_in_arts: unknown[];
      duplicate_files_in_arts: unknown[];
    };
    expect(report.total_catalogue_entries).toBe(28);
    expect(report.total_image_files_in_arts).toBe(25);
    expect(report.matched_artwork_entries).toBe(25);
    expect(report.missing_artwork_entries).toBe(3);
    expect(report.unmatched_images_in_arts.length).toBe(0);
    expect(report.duplicate_files_in_arts.length).toBe(0);
  });

  it('keeps public storefront JSX copy free of technical implementation terminology', () => {
    const storefrontDirs = [
      path.join(ROOT, 'apps', 'storefront', 'src', 'pages'),
      path.join(ROOT, 'apps', 'storefront', 'src', 'components'),
      path.join(ROOT, 'apps', 'storefront', 'src', 'layouts'),
      path.join(ROOT, 'apps', 'storefront', 'src', 'animations'),
    ];

    const forbiddenTerms = /\b(supabase|framer motion|webgl|three\.js|react router|tailwind|typescript|backend|frontend)\b/i;

    for (const dir of storefrontDirs) {
      for (const file of fs.readdirSync(dir)) {
        if (!file.endsWith('.tsx')) continue;
        const content = fs.readFileSync(path.join(dir, file), 'utf8');
        // Strip import statements & TypeScript identifiers to check rendered UI strings/text
        const withoutImports = content
          .split('\n')
          .filter((line) => !line.trim().startsWith('import '))
          .join('\n');
        // Extract JSX text and string literals enclosed in quotes
        const literals = withoutImports.match(/>[^<>{}]+</g) ?? [];
        for (const textNode of literals) {
          expect(textNode).not.toMatch(forbiddenTerms);
        }
      }
    }
  });
});
