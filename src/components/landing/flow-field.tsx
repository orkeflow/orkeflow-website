// Hero background: an automation graph whose links carry light pulses.
// Pure SVG + CSS (landing-motion.css); the network sits to the right so the
// headline on the left stays clean, and slices from the right on narrow screens.

const NODES: [number, number][] = [
  [900, 240],
  [960, 90],
  [1080, 180],
  [1170, 70],
  [1000, 380],
  [1160, 420],
  [930, 580],
  [1090, 640],
];

const LINKS: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [1, 4],
  [0, 4],
  [4, 5],
  [2, 5],
  [4, 6],
  [6, 7],
  [5, 7],
];

export function FlowField() {
  return (
    <svg
      className="flow-field absolute inset-0 h-full w-full"
      viewBox="0 0 1200 760"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      {LINKS.map(([a, b], i) => {
        const d = `M${NODES[a][0]} ${NODES[a][1]} L${NODES[b][0]} ${NODES[b][1]}`;
        return (
          <g key={i}>
            <path d={d} className="flow-link" />
            <path
              d={d}
              pathLength={100}
              className="flow-pulse"
              style={{ animationDelay: `${(i * 0.73) % 4}s`, animationDuration: `${3.2 + (i % 3) * 0.9}s` }}
            />
          </g>
        );
      })}
      {NODES.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={14} className="flow-halo" style={{ animationDelay: `${i * 0.45}s` }} />
          <circle cx={x} cy={y} r={5} className="flow-node" />
        </g>
      ))}
    </svg>
  );
}
