function readCssPx(name: string, fallback: number) {
  if (typeof window === 'undefined') return fallback;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name);
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function getNavOffsetPx() {
  return readCssPx('--nav-height', 76);
}

/** Mirrors the `--anchor-gap` used by html{scroll-padding-top} / [id]{scroll-margin-top}. */
export function getAnchorGapPx() {
  return readCssPx('--anchor-gap', 36);
}

export function scrollExtraForId(id: string) {
  // Per-ID overrides below must stay in sync with the #artworks* rules in globals.css.
  if (id === 'artworks') return 36;
  // Sticky already sits at nav + story-top-gap — keep hash landing tight.
  if (id === 'artworks-story-stage') return 4;
  if (id === 'artworks-browse') return 28;
  return getAnchorGapPx();
}

export function scrollToSection(id: string, behavior: ScrollBehavior = 'smooth') {
  const cleanId = id.replace(/^#/, '');
  const target = document.getElementById(cleanId) || document.querySelector(`#${CSS.escape(cleanId)}`);
  if (!target) return;

  const navHeight = getNavOffsetPx();
  const extra = scrollExtraForId(cleanId);
  const y = target.getBoundingClientRect().top + window.scrollY - navHeight - extra;

  window.history.pushState(null, '', `#${cleanId}`);
  window.scrollTo({ top: Math.max(0, y), behavior });
}
