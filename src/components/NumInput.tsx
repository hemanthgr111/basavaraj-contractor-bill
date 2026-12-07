import { useEffect, useRef, useState } from 'react';

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: number;
  onValue: (n: number) => void;
  allowNegative?: boolean;
};

export function NumInput({ value, onValue, allowNegative, ...rest }: Props) {
  const [text, setText] = useState(value ? String(value) : '');
  const focused = useRef(false);
  const lastSent = useRef<string | null>(null);

  useEffect(() => {
    if (focused.current) return;
    const external = value === 0 ? '' : String(value);
    if (lastSent.current !== null && external === lastSent.current) {
      lastSent.current = null;
      return;
    }
    setText(external);
  }, [value]);

  const pattern = allowNegative ? /^-?\d*\.?\d*$/ : /^\d*\.?\d*$/;

  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      value={text}
      onFocus={(e) => { focused.current = true; rest.onFocus?.(e); }}
      onChange={(e) => {
        const raw = e.target.value;
        if (raw !== '' && raw !== '-' && !pattern.test(raw)) return;
        setText(raw);
        if (raw === '' || raw === '-' || raw === '.' || raw === '-.' || raw.endsWith('.')) {
          lastSent.current = raw;
          onValue(0);
          return;
        }
        const n = Number(raw);
        if (!Number.isNaN(n)) { lastSent.current = raw; onValue(n); }
      }}
      onBlur={(e) => {
        focused.current = false;
        const raw = text.trim();
        const n = raw === '' || raw === '-' || raw === '.' || raw === '-.' ? 0 : Number(raw);
        const safe = Number.isFinite(n) ? n : 0;
        lastSent.current = null;
        onValue(safe);
        setText(safe === 0 ? '' : String(safe));
        rest.onBlur?.(e);
      }}
    />
  );
}
