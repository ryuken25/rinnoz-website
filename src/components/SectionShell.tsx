/**
 * Shared wrapper for the one-page sections: divider, width cap, responsive
 * padding, and the eyebrow / heading / intro stack.
 *
 * Server component — it holds no interactive state, so keeping it off the
 * client bundle costs nothing. Pass already-translated strings in.
 *
 * `Hero` and the gallery grid deliberately bypass this: they need full-bleed
 * layout and their own scroll margins.
 */
type Props = {
  id: string;
  eyebrow?: string;
  title: string;
  intro?: string;
  children: React.ReactNode;
};

export function SectionShell({ id, eyebrow, title, intro, children }: Props) {
  return (
    <section
      id={id}
      className="section-shell mx-auto max-w-[1120px] border-t border-divider px-5 py-14 sm:px-8 lg:px-10 lg:py-16"
    >
      <div data-anim="up" className="mb-7 max-w-3xl">
        {eyebrow ? (
          <p className="mb-2 text-xs font-bold uppercase tracking-[.12em] text-accent">{eyebrow}</p>
        ) : null}
        <h2 className="text-[clamp(1.35rem,3.4vw,1.75rem)] font-bold tracking-[-0.01em] text-ink">
          {title}
        </h2>
        {intro ? <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{intro}</p> : null}
      </div>
      {children}
    </section>
  );
}
