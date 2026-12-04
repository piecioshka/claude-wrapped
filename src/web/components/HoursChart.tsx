const BAR = 8;
const PITCH = 10;

interface HoursChartProps {
  hours: number[];
  peak: number;
  label: string;
}

/** One bar for each hour of the day; the busiest one is printed in ink. */
export function HoursChart({ hours, peak, label }: HoursChartProps) {
  const top = Math.max(...hours);
  return (
    <div className="hours">
      <svg
        className="hours-bars"
        role="img"
        aria-label={label}
        viewBox={`0 0 ${hours.length * PITCH - (PITCH - BAR)} 100`}
        preserveAspectRatio="none"
      >
        {hours.map((count, hour) => (
          <rect
            key={hour}
            className={hour === peak ? 'hours-bar-peak' : undefined}
            x={hour * PITCH}
            y={100 - (count / top) * 100}
            width={BAR}
            height={(count / top) * 100}
          />
        ))}
      </svg>
      <div className="hours-axis" aria-hidden="true">
        {['00:00', '06:00', '12:00', '18:00'].map((time) => (
          <span key={time}>{time}</span>
        ))}
      </div>
    </div>
  );
}
