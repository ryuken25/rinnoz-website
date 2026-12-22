/**
 * Shared heading stack: a plain label, the display title, a short intro.
 * No hooks here, so it works in server and client trees.
 */
type Props = {
  eyebrow?: string;
  title: string;
  intro?: string;
  className?: string;
};

export function SectionHeading({ eyebrow, title, intro, className = '' }: Props) {
  return (
    <div data-anim="up" className={className}>
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <h2 className="h-display mt-2 text-[clamp(3rem,7vw,5.75rem)] text-ink">{title}</h2>
      {intro ? <p className="mt-5 max-w-[46ch] text-[1.05rem] leading-[1.6] text-muted">{intro}</p> : null}
    </div>
  );
}
