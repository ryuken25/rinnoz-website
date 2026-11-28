import { FaqSection } from '@/components/FaqSection';
import { FloatingCta } from '@/components/FloatingCta';
import { Footer } from '@/components/Footer';
import { GalleryPricing } from '@/components/GalleryPricing';
import { Hero } from '@/components/Hero';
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

/**
 * Static, regenerated on demand: saving in /admin calls `revalidatePath('/')`,
 * and the hourly revalidate is only a safety net. Content comes from Neon via
 * `getContent()`, which falls back to the bundled defaults when the database
 * is not configured or unreachable, so the page always renders.
 */
export const revalidate = 3600;

/**
 * The entire public site. Section order defines the anchor order, and the ids
 * (`#top`, `#gallery`, `#pricing`, `#process`, `#faq`, `#order`, `#terms`,
 * `#socials`) are the canonical ones. Pre-redesign anchors are rewritten onto
 * them by `useHashScrollOffset`, which also owns the legacy `#pricelist`,
 * `#form` and `#termsofservice` aliases.
 *
 * `GalleryPricing` renders both #gallery and #pricing; the terms and the admin
 * blocks around them go in between through its slot prop.
 */
export default async function Page() {
  const { content } = await getContent();
  return (
    <ContentProvider content={content}>
      <SiteShell>
        <Navbar />
        <main>
          <CustomBlocks placement="top" />
          <Hero />
          <CustomBlocks placement="afterHero" />
          {/* Terms sit between the gallery and the price list, so visitors read them before ordering. */}
          <GalleryPricing
            betweenSlot={
              <>
                <CustomBlocks placement="afterGallery" />
                <TermsSection />
                <CustomBlocks placement="afterTerms" />
              </>
            }
          />
          <CustomBlocks placement="afterPricing" />
          <ProcessTimeline />
          <CustomBlocks placement="afterProcess" />
          <FaqSection />
          <CustomBlocks placement="afterFaq" />
          <OrderSection />
          <CustomBlocks placement="afterOrder" />
          <CustomBlocks placement="beforeSocials" />
          <SocialCards />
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
