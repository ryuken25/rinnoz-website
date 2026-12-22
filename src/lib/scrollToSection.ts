function readCssPx(name: string, fallback: number) {
  if (typeof window === 'undefined') return fallback;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name);
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function getNavOffsetPx() {
  return readCssPx('--nav-height', 68);
}

/** Mirrors the `--anchor-gap` used by html{scroll-padding-top} / [id]{scroll-margin-top}. */
export function getAnchorGapPx() {
  return readCssPx('--anchor-gap', 0);
}

export function scrollToSection(id: string, behavior: ScrollBehavior = 'smooth') {
  const cleanId = id.replace(/^#/, '');
  const target = document.getElementById(cleanId) || document.querySelector(`#${CSS.escape(cleanId)}`);
  if (!target) return;

  const navHeight = getNavOffsetPx();
  const extra = getAnchorGapPx();
  const y = target.getBoundingClientRect().top + window.scrollY - navHeight - extra;

  window.history.pushState(null, '', `#${cleanId}`);
  window.scrollTo({ top: Math.max(0, y), behavior });
}
