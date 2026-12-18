import type { Category } from '@atelier/shared-types';
import type { StudioSupabaseClient } from './client.js';

export interface CategoryUpsertPayload {
  name: string;
  slug: string;
  description?: string | null;
  display_order: number;
  is_active: boolean;
}

export async function fetchActiveCategories(
  supabase: StudioSupabaseClient,
): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Category[];
}

export async function fetchAllCategoriesAdmin(
  supabase: StudioSupabaseClient,
): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Category[];
}

export async function createCategoryAdmin(
  supabase: StudioSupabaseClient,
  payload: CategoryUpsertPayload,
): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .insert({
      ...payload,
      description: payload.description || null,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Category;
}

export async function updateCategoryAdmin(
  supabase: StudioSupabaseClient,
  id: string,
  payload: Partial<CategoryUpsertPayload>,
): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .update({
      ...payload,
      ...(payload.description !== undefined ? { description: payload.description || null } : {}),
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Category;
}

export async function deleteCategorySafeAdmin(
  supabase: StudioSupabaseClient,
  id: string,
): Promise<void> {
  const { count, error: countError } = await supabase
    .from('artworks')
    .select('id', { count: 'exact', head: true })
    .eq('category_id', id);

  if (countError) throw new Error(countError.message);
  if ((count ?? 0) > 0) {
    throw new Error(
      `This category is currently assigned to ${count} artwork(s). Reassign or deactivate it before deleting.`,
    );
  }

  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
