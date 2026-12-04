import type { RankedItem } from '../../shared/report.ts';
import { useI18n } from '../i18n/index.tsx';

// Longer names are set in condensed letters, so more of them fits.
const LONG_NAME = 16;

/** Names in order, each printed over a bar as long as its count. */
export function RankedList({ items }: { items: RankedItem[] }) {
  const { formatNumber } = useI18n();
  const top = items[0]?.count ?? 0;
  return (
    <ol className="ranked">
      {items.map(({ name, count }) => (
        <li className="ranked-row" key={name}>
          <svg className="ranked-bar" aria-hidden="true">
            <rect width={`${(count / top) * 100}%`} height="100%" />
          </svg>
          <span
            className={
              name.length > LONG_NAME
                ? 'ranked-name ranked-name-long'
                : 'ranked-name'
            }
            title={name}
          >
            {name}
          </span>{' '}
          <span className="ranked-count">{formatNumber(count)}</span>
        </li>
      ))}
    </ol>
  );
}
