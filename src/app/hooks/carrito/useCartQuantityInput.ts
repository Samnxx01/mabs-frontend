/** Estado y confirmación de cantidades; conserva límites y normalización existentes. */
import { useEffect, useState } from 'react';
interface CantidadOptions { value: number; onChange: (value: number) => void; min: number; max: number | null; disabled: boolean }
export function useCartQuantityInput({ value, onChange, min, max, disabled }: CantidadOptions) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const normalize = (raw: string): number => {
    const parsed = Number.parseInt(String(raw).trim(), 10);
    let next = Number.isFinite(parsed) ? parsed : min;
    next = Math.max(min, next);
    if (max != null) next = Math.min(max, next);
    return next;
  };

  const commitDraft = (): void => {
    const next = normalize(draft);
    onChange(next);
    setDraft(String(next));
  };

  const canDecrease = !disabled && value > min;
  const canIncrease = !disabled && (max == null || value < max);

  const disminuir = (): void => onChange(Math.max(min, value - 1));
  const aumentar = (): void => onChange(max != null ? Math.min(max, value + 1) : value + 1);
  return { draft, setDraft, commitDraft, canDecrease, canIncrease, disminuir, aumentar };
}
