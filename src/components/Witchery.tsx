/**
 * The site's witch props: flat, two or three colours, drawn from the palette
 * tokens so every band and both themes recolour them. Purely decorative, so
 * everything here is `aria-hidden` and ignores the pointer.
 *
 * Motion lives in `app/witch.css`. A `data-spell` wrapper only animates while
 * it is on screen, and `data-spell-wait` holds its entrance until it first
 * scrolls in (both are set by `useWitchery`).
 */

const STAR = 'M8 0c.7 4.9 3.1 7.3 8 8-4.9.7-7.3 3.1-8 8-.7-4.9-3.1-7.3-8-8 4.9-.7 7.3-3.1 8-8Z';

/** Followers on the same orbit, each a beat behind the witch: her trail of sparks. */
const TRAIL = [0.55, 0.85, 1.2, 1.6, 2.05];

/** Runes of straight strokes only, as if carved. Drawn around the spell circle. */
const RUNES = ['M0 0v14M0 3l6 4-6 4', 'M0 0v14M0 0l7 5M0 6l7 5', 'M0 0l7 14M7 0L0 14', 'M3.5 0v14M0 4l3.5-4L7 4', 'M0 0v14M7 0v14M0 4l7 6', 'M0 7l3.5-7L7 7l-3.5 7Z', 'M0 0v14l7-7-7-7', 'M3.5 0v14M0 10l3.5 4L7 10'];

/** Thin sigil that turns slowly behind the hero moon. */
export function SpellCircle() {
  return (
    <div className="w-circle" data-spell aria-hidden="true">
      <svg viewBox="0 0 400 400" fill="none" stroke="currentColor" strokeWidth="1.2">
        <circle cx="200" cy="200" r="198" />
        <circle cx="200" cy="200" r="174" />
        {Array.from({ length: 24 }, (_, i) => {
          const angle = `rotate(${i * 15} 200 200)`;
          if (i % 3 === 0) {
            return <path key={i} d={RUNES[i / 3]} transform={`${angle} translate(196.5 7)`} strokeWidth="1.6" />;
          }
          return <circle key={i} cx="200" cy="14" r={i % 3 === 1 ? 1.4 : 3} transform={angle} />;
        })}
      </svg>
    </div>
  );
}

/** Rinn as she draws herself (long pale hair, lilac eyes, dark dress), side-saddle on a broom. */
export function Witch() {
  return (
    <svg viewBox="0 0 220 180" className="w-witch">
      <g className="w-bob">
        <path fill="var(--w-straw)" d="M58 128C42 118 20 114 2 118c5 5 9 8 1 12 8 1 8 6 2 11 9-1 10 5 6 12 21-3 37-12 49-19Z" />
        <path stroke="var(--accent)" strokeWidth="4" d="m55 126 3 11" />
        <path stroke="var(--w-wood)" strokeWidth="6" strokeLinecap="round" d="M56 132 214 112" />
        <g className="w-hair">
          <path fill="var(--w-hair)" d="M124 44c-22 0-34 14-44 30-9 14-22 22-40 22 8 6 18 7 26 5-6 7-13 11-21 13 20 6 42 0 56-14 14-13 24-30 34-44Z" />
        </g>
        <path fill="var(--w-dress)" d="M112 82c-12 12-22 28-26 46 18 8 44 6 62-4 0-16-6-32-14-42Z" />
        <path fill="var(--accent)" d="M86 128c18 8 44 6 62-4l1 6c-20 10-46 12-65 4Z" />
        <path stroke="var(--w-skin)" strokeWidth="8" strokeLinecap="round" fill="none" d="m128 130 5 16M140 127l7 15" />
        <path fill="var(--w-dress)" d="m128 145 10-3 4 10c5 1 9 3 11 7l-21 1ZM142 141l10-4 5 10c5 0 9 2 12 6l-21 4Z" />
        <path stroke="var(--w-dress)" strokeWidth="9" strokeLinecap="round" fill="none" d="m126 88 12 18 14 7" />
        <circle cx="156" cy="116" r="5.5" fill="var(--w-skin)" />
        <path fill="#fff" d="M110 82c8 5 18 5 26 0l-2 9c-7 3-15 3-22 0Z" />
        <path fill="var(--w-skin)" d="M106 50c0-14 10-22 24-22s23 9 23 22c0 8-1 13-3 17-3 9-12 16-20 16-13 0-24-13-24-33Z" />
        <ellipse className="w-eye" cx="142" cy="59" rx="3.4" ry="6" fill="#7C3FC0" />
        <ellipse className="w-eye" cx="125" cy="59" rx="3.4" ry="6" fill="#7C3FC0" />
        <path stroke="#4A2378" strokeWidth="2" strokeLinecap="round" fill="none" d="M119 54q6-5 11-1M138 53q5-3 9 0M131 73q3 3 7 0" />
        <path fill="var(--w-hair)" d="M154 48c-5-1-9-5-11-11-2 6-6 11-12 14l1-9c-4 7-9 12-15 14-1 12-2 22 1 34-14-6-22-24-18-42 4-16 16-24 31-24 14 0 24 9 23 24Z" />
        <path fill="var(--w-hat)" d="M106 28C108 12 100 2 82 2c24-9 50 0 54 24 14 0 26 3 32 9-22 9-62 10-86 1 6-5 14-7 24-8Z" />
        <path fill="var(--accent)" d="M106 28q1-5 0-9c10 2 20 1 28-2q2 4 2 9c-10 4-20 5-30 2Z" />
      </g>
    </svg>
  );
}

/** The roses in the corners of her Carrd, about 30 units wide around the origin. */
function Rose() {
  return (
    <>
      <path fill="var(--rose)" d="M0-16c6-4 13 0 13 6 6 3 6 11 1 15-1 7-8 10-14 8-6 2-13-1-14-8-5-4-5-12 1-15 0-6 7-10 13-6Z" />
      <path stroke="var(--rose-line)" strokeWidth="2" strokeLinecap="round" fill="none" d="M-3-1c0-4 6-4 6 0 0 5-9 5-9-1 0-8 13-8 13 1 0 9-14 11-17 3M10 5C8 11 0 13-5 10" />
    </>
  );
}

const ROSES = [
  { x: 40, y: 58, s: 1.25 },
  { x: 92, y: 26, s: 1.7 },
  { x: 142, y: 62, s: 1.1 },
];

/** Three roses that grow out of a rule and open. */
export function Roses({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 130" className={`w-prop ${className}`} data-spell aria-hidden="true">
      <g className="w-stems" stroke="var(--w-leaf)" strokeWidth="4" strokeLinecap="round" fill="var(--w-leaf)">
        <path fill="none" d="M88 130C84 104 60 92 42 66M92 130C96 96 88 70 92 40M96 130c4-26 26-36 44-60" />
        <path strokeWidth="0" d="M66 96c-16 4-28-2-32-14 16-3 27 2 32 14ZM94 84c12-10 14-22 6-32-10 8-13 20-6 32ZM118 96c4 14 16 20 32 14-6-13-17-18-32-14Z" />
      </g>
      {ROSES.map(({ x, y, s }, i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <g className="w-rose" style={{ '--i': i } as React.CSSProperties}>
            <Rose />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** The witch and her sparks, circling the hero moon, always in front of it. */
export function BroomOrbit() {
  return (
    <div className="w-orbit" data-spell aria-hidden="true">
      <span className="w-x">
        <span className="w-y">
          <span className="w-turn">
            <Witch />
          </span>
        </span>
      </span>
      {TRAIL.map((lag, i) => (
        <span key={lag} className="w-x" style={{ '--lag': `${lag}s`, '--size': 1 - i * 0.16 } as React.CSSProperties}>
          <span className="w-y">
            <svg viewBox="0 0 16 16" className="w-spark">
              <path fill="var(--moon)" d={STAR} />
            </svg>
          </span>
        </span>
      ))}
    </div>
  );
}

const CANDLES = [
  { x: 12, h: 44, w: 20 },
  { x: 42, h: 76, w: 22 },
  { x: 74, h: 30, w: 24 },
  { x: 108, h: 58, w: 20 },
];

/** Candles standing on the first rule of the terms, lit one after another. */
export function Candles({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 124" className={`w-prop ${className}`} data-spell aria-hidden="true">
      {CANDLES.map(({ x, h, w }, i) => {
        const top = 124 - h;
        return (
          <g key={x} style={{ '--i': i } as React.CSSProperties}>
            <path fill="var(--ink)" d={`M${x} 124V${top + 4}q0-4 4-4h${w - 8}q4 0 4 4V124Z`} />
            <path fill="var(--moon)" d={`M${x} ${top + 4}q0-4 4-4h${w - 8}q4 0 4 4v${h * 0.3}q-2.5 5-5 0v-${h * 0.16}q-2.5-4-5 0v${h * 0.26}q-2.5 5-5 0V${top + 10}q-3-4-${w - 15} 0Z`} />
            <path stroke="var(--ink)" strokeWidth="2" d={`M${x + w / 2} ${top}v-6`} />
            <g className="w-light">
              <g className="w-flame">
                <path fill="var(--accent)" d={`M${x + w / 2} ${top - 34}c9 13 10 18 7 24-3 6-11 6-14 0-3-6-2-11 7-24Z`} />
                <path fill="var(--w-core)" d={`M${x + w / 2} ${top - 20}c4 6 5 9 3 12-1.5 3-4.5 3-6 0-2-3-1-6 3-12Z`} />
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

/** Black cat on top of the price card. The tail hangs over the edge and swishes. */
export function Cat({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 150" className={`w-prop ${className}`} data-spell aria-hidden="true">
      <g className="w-cat">
        <path className="w-tail" stroke="var(--btn)" strokeWidth="9" strokeLinecap="round" fill="none" d="M84 98c14 4 20 12 17 24-2 10-12 12-15 22" />
        <path fill="var(--btn)" d="M36 106c-6-20 0-38 14-48h24c15 12 22 30 18 48Z" />
        <g className="w-head">
          <path fill="var(--btn)" d="M36 20 34 0l18 11h16L86 0l-2 20c7 10 7 24-1 32-12 12-34 12-46 0-8-8-8-22-1-32Z" />
          <g className="w-eyes" fill="var(--moon)">
            <path d="M42 34c5-6 11-5 14 1-5 4-10 4-14-1Z" />
            <path d="M78 34c-5-6-11-5-14 1 5 4 10 4 14-1Z" />
          </g>
          <path fill="var(--bg-solid)" d="M57 43h6l-3 3Z" />
          <path stroke="var(--bg-solid)" strokeWidth="1.3" strokeLinecap="round" d="M36 42 22 39M36 46l-13 2M84 42l14-3M84 46l13 2" />
        </g>
        <path stroke="var(--bg-solid)" strokeWidth="1.5" strokeLinecap="round" d="M55 105V88M67 105V88" />
      </g>
    </svg>
  );
}

const DRIPS = [
  { x: 70, w: 34, h: 48 }, { x: 128, w: 22, h: 37 }, { x: 250, w: 40, h: 70 }, { x: 318, w: 24, h: 38 }, { x: 452, w: 30, h: 54 },
  { x: 560, w: 24, h: 38 }, { x: 640, w: 38, h: 62 }, { x: 706, w: 24, h: 38 }, { x: 830, w: 32, h: 76 }, { x: 890, w: 22, h: 37 },
  { x: 1010, w: 36, h: 50 }, { x: 1120, w: 26, h: 39 }, { x: 1196, w: 40, h: 68 }, { x: 1262, w: 22, h: 37 }, { x: 1370, w: 32, h: 52 },
];

/** Loose drops for a 1440 wide viewBox, coloured by the svg's `fill`. */
export function Drips() {
  return (
    <>
      {DRIPS.map(({ x, w, h }, i) => (
        <g key={x} className="w-drip" style={{ '--i': i % 5 } as React.CSSProperties}>
          <path d={`M${x - 14} -60V6q14 0 14 14v${h - 20 - w / 2}a${w / 2} ${w / 2} 0 0 0 ${w} 0v-${h - 20 - w / 2}q0-14 14-14v-66Z`} />
        </g>
      ))}
    </>
  );
}

/** The band above melts into the next one. Put it last inside a `relative` band. */
export function PotionDrips() {
  return (
    <div className="w-drips" data-spell aria-hidden="true">
      <svg viewBox="0 0 1440 110" preserveAspectRatio="xMidYMin slice" fill="var(--bg-solid)">
        <path d="M0 0h1440v9c-60 10-110-2-180 2s-120 12-200 4-150-6-230 0-140 8-220 2-150-8-240 0-150 8-220 2S60 8 0 12Z" />
        <Drips />
        {[250, 640, 1196].map((x, i) => (
          <path key={x} className="w-drop" style={{ '--i': i } as React.CSSProperties} d={`M${x + 19} 60c6 9 8 12 8 16a8 8 0 0 1-16 0c0-4 2-7 8-16Z`} />
        ))}
      </svg>
    </div>
  );
}

const BUBBLES = [
  { x: 92, r: 9 }, { x: 118, r: 6 }, { x: 140, r: 12 }, { x: 166, r: 7 }, { x: 188, r: 10 }, { x: 152, r: 5 }, { x: 106, r: 4 },
];

/** The order as a potion: ingredients drop in, the cauldron keeps bubbling. */
export function Cauldron({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 280 326" className={`w-prop ${className}`} data-spell aria-hidden="true">
      <g className="w-ingredients">
        <path style={{ '--i': 0 } as React.CSSProperties} fill="var(--accent)" transform="translate(96 84) scale(2)" d={STAR} />
        <path style={{ '--i': 1 } as React.CSSProperties} fill="var(--ink)" transform="translate(134 78) scale(1.2)" d="M20.6 2.700A14 14 0 1 0 29.3 20.6 11.6 11.6 0 1 1 20.6 2.700Z" />
        <g style={{ '--i': 2 } as React.CSSProperties}>
          <g transform="translate(186 104)">
            <Rose />
          </g>
        </g>
      </g>
      <g className="w-ladle">
        <path stroke="var(--w-wood)" strokeWidth="9" strokeLinecap="round" d="m158 156 48-116" />
      </g>
      {BUBBLES.map(({ x, r }, i) => (
        <circle key={x} className="w-bubble" style={{ '--i': i } as React.CSSProperties} cx={x} cy="146" r={r} fill={i % 3 === 1 ? 'var(--accent)' : 'var(--moon)'} />
      ))}
      <path fill="var(--ink)" d="M46 150h188c14 40 8 78-24 100l8 24h-16l-10-16c-30 12-74 12-104 0l-10 16H62l8-24c-32-22-38-60-24-100Z" />
      <ellipse cx="140" cy="148" rx="106" ry="20" fill="var(--ink)" />
      <ellipse cx="140" cy="146" rx="92" ry="13" fill="var(--moon)" />
      <path className="w-surface" fill="var(--accent)" d="M72 148c18-8 30 4 50-1s34-8 52-2 24 2 34-1c-10 9-38 14-68 14s-56-3-68-10Z" />
      <path stroke="var(--ink)" strokeWidth="8" fill="none" d="M40 172c-22 0-24 34 4 36M240 172c22 0 24 34-4 36" />
      <path fill="var(--bg-solid)" transform="translate(120 180) scale(1.350)" d="M20.6 2.700A14 14 0 1 0 29.3 20.6 11.6 11.6 0 1 1 20.6 2.700Z" />
      <path stroke="var(--w-wood)" strokeWidth="12" strokeLinecap="round" d="m84 318 112-14M88 303l110 16" />
      {[
        { x: 104, c: 'var(--accent)', s: 0.85 },
        { x: 140, c: 'var(--accent)', s: 1.15 },
        { x: 176, c: 'var(--accent)', s: 0.8 },
        { x: 140, c: 'var(--moon)', s: 0.6 },
      ].map(({ x, c, s }, i) => (
        <g key={i} transform={`translate(${x} 312) scale(${s})`}>
          <path className="w-flame" style={{ '--i': i } as React.CSSProperties} fill={c} d="M0 0c-18-2-24-18-14-32 2 6 5 8 8 8-3-14 3-24 12-32-1 12 14 20 14 36C20-8 12 0 0 0Z" />
        </g>
      ))}
    </svg>
  );
}

/** Drops onto the footer crescent. */
export function WitchHat({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" className={`w-prop ${className}`} data-spell aria-hidden="true">
      <g className="w-hat">
        <path fill="var(--accent)" d="M42 92C52 62 50 36 22 22 62 4 96 26 112 88c18 0 34 4 44 10-34 18-118 20-152 4 8-6 22-9 38-10Z" />
        <path fill="var(--moon)" d="M42 92c2-6 4-12 5-18 20 6 42 4 61-2l4 16c-22 8-48 10-70 4Z" />
        <path fill="var(--footbg)" d="m72 74 14-1 2 17-14 1Zm4 4 1 9 7-1-1-9Z" fillRule="evenodd" />
      </g>
    </svg>
  );
}
