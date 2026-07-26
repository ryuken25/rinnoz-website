/**
 * Decorative starfield / mist / aura / meteor layers.
 *
 * Purely presentational: every layer is `pointer-events:none` and the wrapper is
 * hidden from assistive tech. Styles (and their light-mode dimming) live in
 * globals.css under the `.rz-*` classes.
 *
 * - default: absolutely positioned, fills the nearest positioned ancestor
 * - `fixed`: viewport-pinned backdrop for the whole page (sits behind content)
 * - `meteors={false}`: drop the two shooting stars for section-scoped use
 */
export function Decor({
  fixed = false,
  meteors = true,
  className = '',
}: {
  fixed?: boolean;
  meteors?: boolean;
  className?: string;
}) {
  const classes = ['rz-decor', fixed ? 'rz-decor-fixed' : '', className].filter(Boolean).join(' ');

  return (
    <div className={classes} aria-hidden="true">
      <div className="rz-sky" />
      <div className="rz-sky2" />
      <div className="rz-mist" />
      <div className="rz-aura" />
      {meteors ? (
        <>
          <div className="rz-shoot" />
          <div className="rz-shoot2" />
        </>
      ) : null}
    </div>
  );
}
