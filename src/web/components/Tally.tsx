const GROUP = 5;
const GROUP_WIDTH = 124;
const ROW_HEIGHT = 120;
// Hand-drawn strokes are never quite parallel.
const LEAN = [2, -3, 1, -2, 3, 0, -1];

function stroke(index: number, perRow: number): string {
  const group = Math.floor(index / GROUP);
  const x = (group % perRow) * GROUP_WIDTH + 8;
  const y = Math.floor(group / perRow) * ROW_HEIGHT + 8;
  const position = index % GROUP;
  const lean = LEAN[index % LEAN.length] ?? 0;
  return position === GROUP - 1
    ? `M${x} ${y + 74 + lean}L${x + 100} ${y + 24 + lean}`
    : `M${x + 14 + position * 24 + lean} ${y + 2}V${y}L${x + 14 + position * 24 - lean} ${y + 98}`;
}

interface TallyProps {
  count: number;
  /** How many groups of five one row holds before a second row starts. */
  groupsPerRow: number;
  className: string;
}

function TallySheet({ count, groupsPerRow, className }: TallyProps) {
  const groups = Math.ceil(count / GROUP);
  const rows = Math.max(1, Math.round(Math.sqrt(groups / groupsPerRow)));
  const perRow = Math.ceil(groups / rows);
  const marks = Array.from({ length: count }, (_, index) =>
    stroke(index, perRow),
  );
  return (
    <svg
      className={`tally print ${className}`}
      viewBox={`0 0 ${perRow * GROUP_WIDTH} ${rows * ROW_HEIGHT}`}
      preserveAspectRatio="xMinYMid meet"
      aria-hidden="true"
    >
      <path d={marks.join('')} />
    </svg>
  );
}

/** One tally mark for every day, laid out for a wide and for a tall sheet. */
export function Tally({ count }: { count: number }) {
  return (
    <>
      <TallySheet count={count} groupsPerRow={8} className="tally-wide" />
      <TallySheet count={count} groupsPerRow={2.5} className="tally-tall" />
    </>
  );
}
