'use client';

import { useI18n } from '@/i18n/useI18n';
import type { CmsGalleryItem } from '@/lib/cms/types';
import { useContent } from './ContentProvider';

type GalleryCopy = { title: string; meta: string };
export type GalleryView = CmsGalleryItem & { meta: string };

/**
 * Gallery items as the public site shows them. The title is whatever the admin
 * typed; the caption is the admin's description if there is one, otherwise the
 * translated caption of a built-in piece (`copyIndex`), otherwise nothing.
 */
export function useGalleryItems(): GalleryView[] {
  const { ta } = useI18n();
  const copy = ta<GalleryCopy>('gallery.items');
  const { gallery } = useContent();
  return gallery.map((item) => ({
    ...item,
    meta: item.desc?.trim() || (item.copyIndex !== undefined ? copy[item.copyIndex]?.meta ?? '' : ''),
  }));
}
