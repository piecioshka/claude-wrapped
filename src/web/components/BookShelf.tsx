// Spines per row for one row; more rows follow as the shelf fills up.
const FIRST_ROW = 24;
const MAX_SPINES = 2500;
const PITCH = 10;
const THICKNESS = [8.4, 7, 8.8, 7.6, 8.2];
const HEIGHTS = [92, 80, 96, 86, 90, 74, 94];

/** How many books one spine stands for, so a huge library stays readable. */
export function booksPerSpine(books: number): number {
  return Math.ceil(books / MAX_SPINES);
}

function spine(index: number, columns: number): string {
  const x = (index % columns) * PITCH;
  const floor = (Math.floor(index / columns) + 1) * 100;
  const width = THICKNESS[index % THICKNESS.length] ?? 8;
  const height = HEIGHTS[index % HEIGHTS.length] ?? 90;
  return `M${x} ${floor}v-${height}h${width}v${height}z`;
}

/** A shelf with one spine for every book. */
export function BookShelf({ books }: { books: number }) {
  const spines = Math.ceil(books / booksPerSpine(books));
  const rows = Math.ceil(Math.sqrt(spines / FIRST_ROW));
  const columns = Math.max(FIRST_ROW, Math.ceil(spines / rows));
  const all = Array.from({ length: spines }, (_, index) => index);
  const pick = (accent: boolean) =>
    all
      .filter((index) => (index % 7 === 2 || index % 11 === 5) === accent)
      .map((index) => spine(index, columns))
      .join('');
  return (
    <svg
      className="shelf print"
      viewBox={`0 0 ${columns * PITCH} ${rows * 100}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="fill-ink" d={pick(false)} />
      <path className="fill-accent" d={pick(true)} />
    </svg>
  );
}
