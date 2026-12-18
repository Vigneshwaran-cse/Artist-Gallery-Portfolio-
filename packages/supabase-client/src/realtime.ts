import type { StudioSupabaseClient } from './client.js';

const CATALOG_SYNC_CHANNEL = 'atelier-noire-catalog-sync';

export function broadcastCatalogSync(reason: 'artworks' | 'categories' | 'site_content'): void {
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const channel = new BroadcastChannel(CATALOG_SYNC_CHANNEL);
      channel.postMessage({ reason, timestamp: Date.now() });
      channel.close();
    } catch {
      // Ignore BroadcastChannel errors in restricted contexts
    }
  }
}

export function subscribeToCatalogChanges(
  supabase: StudioSupabaseClient,
  onCatalogChanged: () => void,
): () => void {
  const realtimeChannel = supabase
    .channel('public-studio-catalog')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'artworks' },
      () => onCatalogChanged(),
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'categories' },
      () => onCatalogChanged(),
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'site_content' },
      () => onCatalogChanged(),
    )
    .subscribe();

  let bc: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      bc = new BroadcastChannel(CATALOG_SYNC_CHANNEL);
      bc.onmessage = () => onCatalogChanged();
    } catch {
      bc = null;
    }
  }

  return () => {
    void supabase.removeChannel(realtimeChannel);
    if (bc) {
      bc.close();
    }
  };
}
