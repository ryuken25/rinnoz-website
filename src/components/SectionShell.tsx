import { SectionHeading } from './SectionHeading';

/**
 * Shared wrapper for the one-page sections: width cap, responsive padding, and
 * the heading stack. Server component — pass already-translated strings in.
 *
 * `Hero`, `Gallery` and `PricingSection` deliberately bypass this for their own
 * layouts.
 */
type Props = {
  id: string;
  eyebrow?: string;
  title: string;
  intro?: string;
  align?: 'left' | 'center';
  children: React.ReactNode;
};

export function SectionShell({ id, eyebrow, title, intro, align, children }: Props) {
  return (
    <section id={id} className="section-shell relative mx-auto max-w-[1180px] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
      <SectionHeading eyebrow={eyebrow} title={title} intro={intro} align={align} className="mb-10 lg:mb-14" />
      {children}
    </section>
  );
}
