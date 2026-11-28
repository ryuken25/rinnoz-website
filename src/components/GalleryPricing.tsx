'use client';

import { useState } from 'react';
import { Gallery } from './Gallery';
import { Lightbox } from './Lightbox';
import { PricingSection } from './PricingSection';
import { openOrder } from '@/lib/orderBus';
import type { OrderCrop } from '@/types/order';

/**
 * Client boundary for the two sections that share state with an overlay.
 *
 * `page.tsx` is a Server Component and cannot own the lightbox index or pass
 * callbacks down, so the stateful pair is grouped here. `Lightbox` renders last
 * and fixed, which keeps it above the navbar without a portal.
 */
export function GalleryPricing({ betweenSlot }: { betweenSlot?: React.ReactNode }) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  return (
    <>
      <Gallery onOpenLightbox={setLightboxIndex} />

      {betweenSlot}

      <PricingSection
        onOrder={(commissionStyle, type, characterCount, background) =>
          openOrder({ commissionStyle, type: type as OrderCrop, characterCount, background })
        }
      />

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
