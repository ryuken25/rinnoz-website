import type { OrderBackground, OrderCrop, OrderStyle } from '@/types/order';

/**
 * Tiny event bus for opening the order modal from anywhere.
 *
 * The alternative — threading `onOrder` props from `page.tsx` down through the
 * sections — does not work here: `page.tsx` is a Server Component and cannot
 * hold the modal's open state or pass callbacks across that boundary. A module
 * event keeps every section free of shared state while still letting the
 * pricing card hand over the tier the visitor was looking at.
 */
export type OrderPrefill = {
  commissionStyle?: OrderStyle;
  type?: OrderCrop;
  characterCount?: number;
  background?: OrderBackground;
};

const EVENT = 'rinnoz:open-order';

export function openOrder(prefill?: OrderPrefill) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<OrderPrefill>(EVENT, { detail: prefill ?? {} }));
}

export function onOpenOrder(handler: (prefill: OrderPrefill) => void) {
  const listener = (e: Event) => handler((e as CustomEvent<OrderPrefill>).detail ?? {});
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
