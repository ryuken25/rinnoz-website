/** The RinnOZ crescent, cut like the hero moon: a disc with a second disc taken out of it. */
export function Crescent({ className = '', flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className} style={flip ? { transform: 'scaleX(-1)' } : undefined}>
      <path fill="currentColor" d="M20.6 2.7A14 14 0 1 0 29.3 20.6 11.6 11.6 0 1 1 20.6 2.7Z" />
    </svg>
  );
}
