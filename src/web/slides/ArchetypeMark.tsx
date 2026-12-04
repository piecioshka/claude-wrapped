import type { ArchetypeId } from '../../shared/report.ts';
import { MARK_SIZE, MARKS } from './marks.ts';

export function ArchetypeMark({ id }: { id: ArchetypeId }) {
  return (
    <svg
      className="mark print"
      viewBox={`0 0 ${MARK_SIZE} ${MARK_SIZE}`}
      aria-hidden="true"
    >
      {MARKS[id].map(({ ink, d, line, round }) => (
        <path
          key={d}
          className={line ? `line-${ink}` : `fill-${ink}`}
          strokeWidth={line}
          strokeLinecap={round ? 'round' : undefined}
          d={d}
        />
      ))}
    </svg>
  );
}
