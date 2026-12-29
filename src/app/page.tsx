import { Fragment } from 'react';
import { FaqSection } from '@/components/FaqSection';
import { FloatingCta } from '@/components/FloatingCta';
import { Footer } from '@/components/Footer';
import { GalleryWithLightbox, PricingWithOrder } from '@/components/GalleryWithLightbox';
import { Hero } from '@/components/Hero';
import { Intro } from '@/components/Intro';
import { Navbar } from '@/components/Navbar';
import { OrderModal } from '@/components/OrderModal';
import { OrderSection } from '@/components/OrderSection';
import { ProcessTimeline } from '@/components/ProcessTimeline';
import { SiteShell } from '@/components/SiteShell';
import { SocialCards } from '@/components/SocialCards';
import { TermsSection } from '@/components/TermsSection';
import { ContentProvider } from '@/components/cms/ContentProvider';
import { AnnouncementPopup } from '@/components/cms/AnnouncementPopup';
import { CustomBlocks } from '@/components/cms/CustomBlocks';
import { getContent } from '@/lib/cms/store';
import type { BlockPlacement, SectionId } from '@/lib/cms/types';

/** Each built-in section and the custom-block slot that follows it. */
const SECTIONS: Record<SectionId, { node: React.ReactNode; before?: BlockPlacement; after?: BlockPlacement }> = {
  gallery: { node: <GalleryWithLightbox />, after: 'afterGallery' },
  terms: { node: <TermsSection />, after: 'afterTerms' },
  pricing: { node: <PricingWithOrder />, after: 'afterPricing' },
  process: { node: <ProcessTimeline />, after: 'afterProcess' },
  faq: { node: <FaqSection />, after: 'afterFaq' },
  order: { node: <OrderSection />, after: 'afterOrder' },
  socials: { node: <SocialCards />, before: 'beforeSocials' },
};

/**
 * Static, regenerated on demand: saving in /admin calls `revalidatePath('/')`,
 * and the hourly revalidate is only a safety net. Content comes from Neon via
 * `getContent()`, which falls back to the bundled defaults when the database
 * is not configured or unreachable, so the page always renders.
 */
export const revalidate = 3600;

/**
 * The entire public site. The hero is always first; the sections after it
 * render in the order chosen in /admin ("Urutan section", `content.layout`),
 * each followed by its custom-block slot. Their ids
 * (`#top`, `#gallery`, `#pricing`, `#process`, `#faq`, `#order`, `#terms`,
 * `#socials`) are the canonical ones. Pre-redesign anchors are rewritten onto
 * them by `useHashScrollOffset`, which also owns the legacy `#pricelist`,
 * `#form` and `#termsofservice` aliases.
 *
 * The contact section has a slot before it instead of after; "bottom" always
 * closes the page, whatever comes last.
 */
export default async function Page() {
  const { content } = await getContent();
  return (
    <ContentProvider content={content}>
      <Intro />
      <SiteShell>
        <Navbar />
        <main id="main" tabIndex={-1} className="outline-none">
          <CustomBlocks placement="top" />
          <Hero />
          <CustomBlocks placement="afterHero" />
          {content.layout.order.map((id) => {
            const { node, before, after } = SECTIONS[id];
            return (
              <Fragment key={id}>
                {before ? <CustomBlocks placement={before} /> : null}
                {node}
                {after ? <CustomBlocks placement={after} /> : null}
              </Fragment>
            );
          })}
          <CustomBlocks placement="bottom" />
        </main>
        <Footer />
        <FloatingCta />
        <OrderModal />
        <AnnouncementPopup />
      </SiteShell>
    </ContentProvider>
  );
}
