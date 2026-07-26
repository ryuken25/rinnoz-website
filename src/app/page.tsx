import { Decor } from '@/components/Decor';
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

/**
 * The entire public site. Section order defines the anchor order, and the ids
 * (`#top`, `#gallery`, `#pricing`, `#process`, `#faq`, `#order`, `#terms`,
 * `#socials`) are the canonical ones — pre-redesign anchors are rewritten onto
 * them by `useHashScrollOffset`, which also owns the legacy `#pricelist`,
 * `#form` and `#termsofservice` aliases. There is deliberately no inline
 * redirect script here any more: the old one only ran at parse time and pushed
 * a history entry on every rewrite.
 */
export default function Page() {
  return (
    <SiteShell>
      <Decor fixed />
      <Navbar />
      <main>
        <Hero />
        <GalleryPricing />
        <ProcessTimeline />
        <FaqSection />
        <OrderSection />
        <TermsSection />
        <SocialCards />
      </main>
      <Footer />
      <FloatingCta />
      <OrderModal />
    </SiteShell>
  );
}
