export type IntroPatternKind = 'grid' | 'orbit' | 'constellation' | 'concentric';

const CONSTELLATION_NODES: readonly [number, number, number][] = [
  [180, 140, 2.2],
  [340, 210, 1.8],
  [520, 130, 2.6],
  [710, 240, 1.9],
  [880, 160, 2.4],
  [1040, 280, 1.7],
  [260, 390, 2.1],
  [440, 350, 1.6],
  [610, 440, 2.8],
  [790, 390, 1.9],
  [970, 470, 2.2],
  [320, 560, 1.8],
  [540, 590, 2.1],
  [740, 560, 2.5],
  [910, 610, 1.7],
];

const CONSTELLATION_LINKS: readonly [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [1, 7],
  [3, 9],
  [6, 7],
  [7, 8],
  [8, 9],
  [9, 10],
  [6, 11],
  [8, 12],
  [12, 13],
  [13, 14],
  [9, 13],
];

export function IntroPattern({
  kind,
  className,
}: {
  kind: IntroPatternKind;
  className?: string;
}) {
  if (kind === 'grid') {
    const id = 'intro-pattern-grid';
    return (
      <svg
        className={className}
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <pattern id={id} width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M 60 0 L 0 0 0 60" stroke="currentColor" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="1200" height="720" fill={`url(#${id})`} />
        <line x1="0" y1="360" x2="1200" y2="360" stroke="currentColor" strokeWidth="1" strokeOpacity="0.6" />
        <line x1="600" y1="0" x2="600" y2="720" stroke="currentColor" strokeWidth="1" strokeOpacity="0.6" />
      </svg>
    );
  }

  if (kind === 'orbit') {
    return (
      <svg
        className={className}
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
      >
        <ellipse cx="600" cy="360" rx="190" ry="90" stroke="currentColor" strokeWidth="1" transform="rotate(-14 600 360)" />
        <ellipse cx="600" cy="360" rx="330" ry="155" stroke="currentColor" strokeWidth="1" transform="rotate(10 600 360)" />
        <ellipse cx="600" cy="360" rx="480" ry="225" stroke="currentColor" strokeWidth="1" strokeDasharray="5 9" transform="rotate(-6 600 360)" />
        <ellipse cx="600" cy="360" rx="610" ry="285" stroke="currentColor" strokeWidth="1" strokeOpacity="0.65" />
        <circle cx="426" cy="316" r="3.5" fill="currentColor" />
        <circle cx="892" cy="412" r="3" fill="currentColor" />
        <circle cx="776" cy="148" r="2.5" fill="currentColor" />
      </svg>
    );
  }

  if (kind === 'constellation') {
    return (
      <svg
        className={className}
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
      >
        {CONSTELLATION_LINKS.map(([a, b]) => {
          const from = CONSTELLATION_NODES[a];
          const to = CONSTELLATION_NODES[b];
          return (
            <line
              key={`${a}-${b}`}
              x1={from[0]}
              y1={from[1]}
              x2={to[0]}
              y2={to[1]}
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity="0.65"
            />
          );
        })}
        {CONSTELLATION_NODES.map(([cx, cy, r], idx) => (
          <circle key={idx} cx={cx} cy={cy} r={r} fill="currentColor" />
        ))}
      </svg>
    );
  }

  return (
    <svg
      className={className}
      viewBox="0 0 1200 720"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
    >
      {[90, 165, 245, 330, 420, 515, 615].map((radius) => (
        <circle
          key={radius}
          cx="600"
          cy="360"
          r={radius}
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray={radius % 2 === 0 ? '4 10' : undefined}
        />
      ))}
    </svg>
  );
}
