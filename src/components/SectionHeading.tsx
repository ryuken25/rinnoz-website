/**
 * Shared heading stack: gold ornament eyebrow, serif title, short intro.
 * `align="center"` is used for the sections that read like a page of a book
 * (process, FAQ, socials); the rest sit left-aligned next to their content.
 *
 * `data-rule` is picked up by `useScrollFx` to draw the gold underline in as the
 * heading scrolls into view. No hooks here, so it works in server and client trees.
 */
type Props = {
  eyebrow?: string;
  title: string;
  intro?: string;
  align?: 'left' | 'center';
  className?: string;
};

export function SectionHeading({ eyebrow, title, intro, align = 'left', className = '' }: Props) {
  const center = align === 'center';
  return (
    <div data-anim="up" className={`${center ? 'mx-auto text-center' : ''} max-w-3xl ${className}`}>
      {eyebrow ? <p className="ornament">{eyebrow}</p> : null}
      <h2 className="h-display mt-3 text-[clamp(2.1rem,5.4vw,3.4rem)] text-ink">{title}</h2>
      <div data-rule className={`rule-gold mt-4 h-px w-28 ${center ? 'mx-auto' : ''}`} />
      {intro ? (
        <p className={`mt-4 text-[15px] leading-[1.7] text-muted sm:text-[16px] ${center ? 'mx-auto max-w-2xl' : 'max-w-2xl'}`}>
          {intro}
        </p>
      ) : null}
    </div>
  );
}
