/**
 * Commission workflow steps. Labels live in the i18n dictionary under
 * `process.steps` and pair to this list **by index**; this module only fixes
 * the ordering and the displayed step numbers.
 */
export type ProcessStep = {
  key: string;
  /** Zero-padded ordinal shown on the card. */
  n: string;
};

export const processSteps: readonly ProcessStep[] = [
  { key: 'terms', n: '01' },
  { key: 'form', n: '02' },
  { key: 'review', n: '03' },
  { key: 'sketch', n: '04' },
  { key: 'payment', n: '05' },
  { key: 'rendering', n: '06' },
  { key: 'delivery', n: '07' },
] as const;
