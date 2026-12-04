import { useEntrance } from '../motion/useEntrance.ts';
import { FitType } from './FitType.tsx';

/** A name that stretches to fill its box; it may break at spaces or hyphens. */
export function BigName({ text }: { text: string }) {
  const progress = useEntrance();
  const spaced = text.includes(' ');
  return (
    <FitType
      parts={text.split(spaced ? ' ' : /(?<=-)/)}
      joint={spaced ? ' ' : ''}
      progress={progress}
      anchor="top"
    />
  );
}
