'use client';

import { useState } from 'react';
import { Gallery } from './Gallery';
import { Lightbox } from './Lightbox';
import { PricingSection } from './PricingSection';
import { openOrder } from '@/lib/orderBus';
import type { OrderCrop } from '@/types/order';

/**
 * Client boundaries for the sections that need callbacks. `page.tsx` is a
 * Server Component and cannot own the lightbox index or pass functions down.
 * `Lightbox` renders last and fixed, which keeps it above the navbar without a
 * portal.
 */
export function GalleryWithLightbox() {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  return (
    <>
      <Gallery onOpenLightbox={setLightboxIndex} />
      <Lightbox
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onOrder={() => {
          setLightboxIndex(null);
          openOrder();
        }}
      />
    </>
  );
}

export function PricingWithOrder() {
  return (
    <PricingSection
      onOrder={(commissionStyle, type, characterCount, background) =>
        openOrder({ commissionStyle, type: type as OrderCrop, characterCount, background })
      }
    />
  );
}
