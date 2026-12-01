import { useEffect, useState } from 'react';

type Props = {
  value: number;
  min: number;
  max: number;

  /** Called with each valid value as the reader types, within min–max. */
  onChange: (value: number) => void;

  'aria-label': string;

  /** The input's step. Whole numbers by default; any other step keeps typed decimals. */
  step?: number | 'any';

  /** How the current value is shown, e.g. to a few decimals. Default: as is. */
  format?: (value: number) => string;
};

/**
 * A number input that doesn't fight the reader's typing. While they type a
 * partial value (e.g. "1" on the way to "150"), it's kept as a draft; valid
 * values are applied as soon as they're typed; leaving the field shows the
 * current value again.
 */
export function NumberField({ value, min, max, onChange, 'aria-label': ariaLabel, step = 1, format = String }: Props) {
  const [draft, setDraft] = useState(format(value));

  // Follow changes made elsewhere, e.g. the slider next to it, but not the
  // reader's own typing (e.g. "1." on the way to "1.25").
  useEffect(() => setDraft((current) => (Number(current) === value ? current : format(value))), [value, format]);

  return (
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      value={draft}
      aria-label={ariaLabel}
      onChange={(event) => {
        setDraft(event.target.value);
        const typed = Number(event.target.value);
        if (event.target.value !== '' && Number.isFinite(typed) && typed >= min && typed <= max) {
          onChange(step === 1 ? Math.round(typed) : typed);
        }
      }}
      onBlur={() => setDraft(format(value))}
    />
  );
}
