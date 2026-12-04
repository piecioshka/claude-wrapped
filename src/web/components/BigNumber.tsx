import { useI18n } from '../i18n/index.tsx';
import { useEntrance } from '../motion/useEntrance.ts';
import { FitType } from './FitType.tsx';

interface BigNumberProps {
  value: number;
  /** Defaults to the number format of the language. */
  format?: (value: number) => string;
  anchor?: 'top' | 'bottom';
}

/** Counts up and stretches at the same time, then fills its line. */
export function BigNumber({ value, format, anchor }: BigNumberProps) {
  const { formatNumber } = useI18n();
  const progress = useEntrance();
  const print = format ?? formatNumber;
  return (
    <FitType
      parts={[print(value)]}
      printed={() => print(Math.round(value * progress))}
      progress={progress}
      anchor={anchor}
    />
  );
}
