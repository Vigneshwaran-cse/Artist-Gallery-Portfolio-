import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit2, Trash2 } from 'lucide-react';
import { categoryInputSchema, slugify, type Category } from '@atelier/shared-types';
import {
  EditorialEmptyState,
  FieldWrapper,
  StudioButton,
  StudioInput,
  StudioNotice,
  StudioSpinner,
  StudioTextarea,
} from '@atelier/shared-ui';
import {
  createCategoryAdmin,
  deleteCategorySafeAdmin,
  updateCategoryAdmin,
} from '@atelier/supabase-client';
import { useAdminCatalogSync, useAllCategoriesAdmin } from '../hooks/useAdminQueries';
import { requireAdminClient } from '../lib/supabase';

export const CategoriesPage: React.FC = () => {
  const { data: categories = [], isLoading } = useAllCategoriesAdmin();
  const syncCatalog = useAdminCatalogSync();
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null,
  );

  const form = useForm({
    resolver: zodResolver(categoryInputSchema),
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      display_order: 0,
      is_active: true,
    },
  });

  const watchedName = form.watch('name');
  useEffect(() => {
    if (!editingCategory && watchedName && !form.getFieldState('slug').isDirty) {
      form.setValue('slug', slugify(watchedName));
    }
  }, [editingCategory, watchedName, form]);

  const startEdit = (cat: Category) => {
    setEditingCategory(cat);
    setNotice(null);
    form.reset({
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? '',
      display_order: cat.display_order,
      is_active: cat.is_active,
    });
  };

  const resetForm = () => {
    setEditingCategory(null);
    form.reset({
      name: '',
      slug: '',
      description: '',
      display_order: categories.length,
      is_active: true,
    });
  };

  const onSubmit = form.handleSubmit(async (values) => {
    setNotice(null);
    try {
      const client = requireAdminClient();
      if (editingCategory) {
        await updateCategoryAdmin(client, editingCategory.id, values);
        setNotice({ tone: 'success', message: `Updated category "${values.name}".` });
      } else {
        await createCategoryAdmin(client, values);
        setNotice({ tone: 'success', message: `Created category "${values.name}".` });
      }
      syncCatalog('categories');
      resetForm();
    } catch (err) {
      setNotice({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to save category.',
      });
    }
  });

  const toggleActive = async (cat: Category) => {
    setNotice(null);
    try {
      const client = requireAdminClient();
      await updateCategoryAdmin(client, cat.id, { is_active: !cat.is_active });
      syncCatalog('categories');
    } catch (err) {
      setNotice({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to toggle category.',
      });
    }
  };

  const handleDelete = async (cat: Category) => {
    setNotice(null);
    try {
      const client = requireAdminClient();
      await deleteCategorySafeAdmin(client, cat.id);
      syncCatalog('categories');
      setNotice({ tone: 'success', message: `Removed category "${cat.name}".` });
    } catch (err) {
      setNotice({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Unable to delete category.',
      });
    }
  };

  return (
    <div className="space-y-8">
      <header className="border-b border-[#704638]/18 pb-6 space-y-1.5">
        <div className="flex items-center gap-3">
          <p className="text-[12px] uppercase tracking-[0.2em] text-[#9A4F38] font-semibold">
            Gallery Taxonomy
          </p>
          <span className="h-[1.5px] w-8 bg-[#A85F48]/50" aria-hidden="true" />
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#2B1C14]">
          Categories
        </h1>
        <p className="text-sm text-[#54362B] mt-1">
          Create, reorder, activate, or safely archive categories shown in the public gallery.
        </p>
      </header>

      {notice && <StudioNotice tone={notice.tone} message={notice.message} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={onSubmit}
          className="lg:col-span-5 studio-glass-strong p-6 rounded-2xl space-y-4"
        >
          <h2 className="font-serif text-2xl text-[#3A281F]">
            {editingCategory ? `Edit "${editingCategory.name}"` : 'Add Category'}
          </h2>

          <FieldWrapper
            label="Category Name"
            htmlFor="cat-name"
            error={form.formState.errors.name?.message}
            required
          >
            <StudioInput
              id="cat-name"
              placeholder="e.g., Animal Drawings"
              {...form.register('name')}
            />
          </FieldWrapper>

          <FieldWrapper
            label="Slug"
            htmlFor="cat-slug"
            error={form.formState.errors.slug?.message}
            required
          >
            <StudioInput
              id="cat-slug"
              placeholder="animal-drawings"
              {...form.register('slug')}
            />
          </FieldWrapper>

          <FieldWrapper
            label="Description (Optional)"
            htmlFor="cat-desc"
            error={form.formState.errors.description?.message}
          >
            <StudioTextarea id="cat-desc" {...form.register('description')} />
          </FieldWrapper>

          <div className="grid grid-cols-2 gap-4 items-end">
            <FieldWrapper
              label="Display Order"
              htmlFor="cat-order"
              error={form.formState.errors.display_order?.message}
            >
              <StudioInput
                id="cat-order"
                type="number"
                min={0}
                {...form.register('display_order', { valueAsNumber: true })}
              />
            </FieldWrapper>

            <label className="flex items-center gap-2 min-h-[44px] text-sm cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#A85F48]"
                {...form.register('is_active')}
              />
              <span>Active publicly</span>
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <StudioButton
              type="submit"
              loading={form.formState.isSubmitting}
              className="flex-1"
            >
              {editingCategory ? 'Update Category' : 'Create Category'}
            </StudioButton>
            {editingCategory && (
              <StudioButton variant="secondary" onClick={resetForm}>
                Cancel
              </StudioButton>
            )}
          </div>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {isLoading ? (
            <StudioSpinner label="Loading categories" />
          ) : categories.length === 0 ? (
            <EditorialEmptyState
              title="No Categories Created Yet"
              description="Add your first gallery category on the left to organize your published artworks."
            />
          ) : (
            categories.map((cat) => (
              <div
                key={cat.id}
                className="studio-glass p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#A85F48]/40 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-medium text-[#704638]">
                      #{cat.display_order}
                    </span>
                    <h3 className="font-serif text-xl text-[#3A281F]">{cat.name}</h3>
                    <span
                      className={`px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] rounded-[2px] border ${
                        cat.is_active
                          ? 'bg-[#89917A]/20 text-[#28382D] border-[#89917A]/40'
                          : 'bg-[#E9DCCE] text-[#704638] border-[#704638]/25'
                      }`}
                    >
                      {cat.is_active ? 'Active' : 'Hidden'}
                    </span>
                  </div>
                  <p className="text-xs text-[#704638]">/{cat.slug}</p>
                  {cat.description && (
                    <p className="text-xs text-[#3A281F]/80">{cat.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void toggleActive(cat)}
                    className="px-3 py-1.5 text-xs uppercase tracking-[0.1em] border border-[#704638]/30 bg-[#F7F1E8] rounded-[2px]"
                  >
                    {cat.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(cat)}
                    aria-label={`Edit ${cat.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center border border-[#704638]/30 bg-[#F7F1E8] rounded-[2px]"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(cat)}
                    aria-label={`Delete ${cat.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center border border-[#8C2F26]/30 text-[#8C2F26] rounded-[2px] hover:bg-[#F8ECE9]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
