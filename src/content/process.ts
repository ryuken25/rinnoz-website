/**
 * Commission workflow steps. Copy lives in the i18n dictionary under
 * `process.steps` ({ title, body }) and pairs to this list **by index**; this
 * module only fixes the ordering and the displayed numerals.
 */
export type ProcessStep = {
  key: string;
  /** Roman numeral shown in the step seal. */
  n: string;
};

export const processSteps: readonly ProcessStep[] = [
  { key: 'terms', n: 'I' },
  { key: 'form', n: 'II' },
  { key: 'sketch', n: 'III' },
  { key: 'payment', n: 'IV' },
  { key: 'rendering', n: 'V' },
  { key: 'delivery', n: 'VI' },
] as const;
