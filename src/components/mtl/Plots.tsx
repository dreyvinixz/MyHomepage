import { useState } from 'react';
import type { ReactNode } from 'react';
import type { Language } from '../../translations';

type XY = [number, number];
type XYZ = [number, number, number];
type Series = { points: XY[]; color: string; kind?: 'dots' | 'bars' };
type SpatialSeries = { points: XYZ[]; color: string; labels?: Record<number, string> };

export const blue = '#81baff';
export const jade = '#65ddbc';
export const peach = '#ffb58d';
export const lilac = '#c1a9ff';
const grid = '#2a3d58';
const ink = '#cadcf5';

export const sample = (count: number, start: number, end: number, fn: (x: number) => number): XY[] =>
  Array.from({ length: count }, (_, i) => {
    const x = start + (end - start) * i / (count - 1);
    return [x, fn(x)];
  });

export function Figure({ title, caption, children }: { title: string; caption: string; children: ReactNode }) {
  return <figure className="mtl-figure">
    <h3>{title}</h3>
    {children}
    <figcaption>{caption}</figcaption>
  </figure>;
}

export function Plot2D({ title, xLabel, yLabel, xTicks, yTicks, xNames, series, locale, reference }: {
  title: string; xLabel: string; yLabel: string; xTicks: number[]; yTicks: number[];
  xNames?: string[]; series: Series[]; locale: string; reference?: { axis: 'x' | 'y'; value: number };
}) {
  const left = 65;
  const right = 533;
  const top = 33;
  const bottom = 218;
  const x = (value: number) => left + (right - left) * (value - xTicks[0]) / (xTicks[xTicks.length - 1] - xTicks[0]);
  const y = (value: number) => bottom - (bottom - top) * (value - yTicks[0]) / (yTicks[yTicks.length - 1] - yTicks[0]);
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
  const bars = series.filter(line => line.kind === 'bars');
  const zero = Math.max(yTicks[0], Math.min(yTicks[yTicks.length - 1], 0));
  const barWidth = Math.min(30, (right - left) / (xTicks.length * (bars.length + 1)));
  return <svg className="mtl-plot" viewBox="0 0 550 280" role="img" aria-label={title}>
    {yTicks.map(tick => <g key={tick}><line x1={left} x2={right} y1={y(tick)} y2={y(tick)} stroke={grid} /><text x={left - 9} y={y(tick) + 4} textAnchor="end">{format.format(tick)}</text></g>)}
    {xTicks.map((tick, i) => <g key={tick}><line x1={x(tick)} x2={x(tick)} y1={top} y2={bottom} stroke={grid} /><text x={x(tick)} y={bottom + 21} textAnchor="middle">{xNames?.[i] ?? format.format(tick)}</text></g>)}
    {reference && (reference.axis === 'x'
      ? <line x1={x(reference.value)} x2={x(reference.value)} y1={top} y2={bottom} stroke={peach} strokeDasharray="5 6" />
      : <line x1={left} x2={right} y1={y(reference.value)} y2={y(reference.value)} stroke={peach} strokeDasharray="5 6" />)}
    {series.map((line, i) => <g key={i} fill={line.color}>
      {line.kind === 'bars' ? line.points.map(([a, b]) => <rect key={a} x={x(a) + (bars.indexOf(line) - bars.length / 2) * barWidth + 1} y={Math.min(y(b), y(zero))} width={barWidth - 2} height={Math.abs(y(zero) - y(b))} rx={2} />)
        : line.kind === 'dots' ? line.points.map(([a, b]) => <circle key={a} cx={x(a)} cy={y(b)} r={5} stroke="#111e32" strokeWidth={2} />)
        : <polyline points={line.points.map(([a, b]) => x(a) + ',' + y(b)).join(' ')} fill="none" stroke={line.color} strokeWidth={2.6} strokeLinejoin="round" />}
    </g>)}
    <text x={(left + right) / 2} y="269" textAnchor="middle">{xLabel}</text>
    <text x={left} y="19">{yLabel}</text>
  </svg>;
}

export function Legend({ entries }: { entries: [string, string][] }) {
  return <ul className="mtl-legend">{entries.map(([color, label]) => <li key={label}><i style={{ background: color }} />{label}</li>)}</ul>;
}

const lattice = Array.from({ length: 21 }, (_, i) => i / 20);
type Surface = {
  x: XY; y: XY; fn: (x: number, y: number) => number; color: string; meshOnly?: boolean;
};

export function Plot3D({ language, title, bounds, axes, surfaces = [], lines = [], cubes = [], initialView = [-42, 29] }: {
  language: Language; title: string; bounds: [XYZ, XYZ]; axes: [string, string, string];
  surfaces?: Surface[]; lines?: SpatialSeries[]; cubes?: XYZ[]; initialView?: XY;
}) {
  const pt = language === 'pt';
  const [yaw, setYaw] = useState(initialView[0]);
  const [pitch, setPitch] = useState(initialView[1]);
  const a = yaw * Math.PI / 180;
  const b = pitch * Math.PI / 180;
  const [lo, hi] = bounds;
  function project(point: XYZ) {
    const [x, y, z] = point.map((value, i) => (value - lo[i]) / (hi[i] - lo[i]) - .5);
    const horizontal = x * Math.cos(a) - y * Math.sin(a);
    const depth = x * Math.sin(a) + y * Math.cos(a);
    return { x: 275 + horizontal * 277, y: 179 + depth * 237 * Math.sin(b) - z * 164 * Math.cos(b), d: depth * Math.cos(b) + z * Math.sin(b) };
  }
  const pair = (v: XYZ) => { const p = project(v); return p.x + ',' + p.y; };
  const poly = (points: XYZ[]) => points.map(pair).join(' ');
  const faces = surfaces.flatMap(surface => lattice.slice(0, -1).flatMap((u, i) => lattice.slice(0, -1).map((v, j) => {
    const vertices = [[u, v], [lattice[i + 1], v], [lattice[i + 1], lattice[j + 1]], [u, lattice[j + 1]]].map(([f, g]): XYZ => {
      const x = surface.x[0] + f * (surface.x[1] - surface.x[0]);
      const y = surface.y[0] + g * (surface.y[1] - surface.y[0]);
      return [x, y, surface.fn(x, y)];
    });
    return { vertices, color: surface.color, opacity: surface.meshOnly ? 0 : 0.26 };
  })));
  for (const [x, y, z] of cubes) {
    const x1 = x + .87, y1 = y + .87, z1 = z + .87;
    const bottom: XYZ[] = [[x, y, z], [x1, y, z], [x1, y1, z], [x, y1, z]];
    const top = bottom.map(([u, v]): XYZ => [u, v, z1]);
    faces.push({ vertices: top, color: blue, opacity: .68 });
    bottom.forEach((point, i) => {
      const next = (i + 1) % 4;
      faces.push({ vertices: [point, bottom[next], top[next], top[i]], color: i % 2 ? jade : blue, opacity: .45 });
    });
  }
  const sorted = faces.map(face => ({ ...face, depth: face.vertices.reduce((sum, vertex) => sum + project(vertex).d, 0) / face.vertices.length }))
    .sort((first, second) => first.depth - second.depth);
  const far: XYZ[] = [[hi[0], lo[1], lo[2]], [lo[0], hi[1], lo[2]], [lo[0], lo[1], hi[2]]];

  return <>
    <svg className="mtl-plot mtl-plot-3d" viewBox="0 0 550 350" role="img" aria-label={title}>
      <polygon points={poly([lo, far[0], [hi[0], hi[1], lo[2]], far[1]])} fill="#142439" stroke={grid} />
      {lattice.filter((_, i) => i % 5 === 0).map(t => {
        const x = lo[0] + t * (hi[0] - lo[0]);
        const y = lo[1] + t * (hi[1] - lo[1]);
        return <g key={t} stroke={grid} fill="none"><polyline points={poly([[x, lo[1], lo[2]], [x, hi[1], lo[2]]])} /><polyline points={poly([[lo[0], y, lo[2]], [hi[0], y, lo[2]]])} /></g>;
      })}
      {sorted.map(({ vertices, color, opacity }, i) => <polygon key={i} points={poly(vertices)} fill={color} fillOpacity={opacity} stroke={color} strokeOpacity={0.51} strokeWidth={.65} />)}
      {far.map((point, i) => {
        const p = project(point);
        const base = project(lo);
        return <g key={i}><polyline points={poly([lo, point])} fill="none" stroke={ink} strokeOpacity={.65} />
          <text x={p.x + (i === 2 ? 9 : 0)} y={p.y + (i === 2 ? -5 : p.y > base.y ? 16 : -9)} textAnchor={i === 2 ? 'start' : 'middle'}>{axes[i]}</text></g>;
      })}
      {lines.map((line, i) => <g key={i} fill={line.color}>
        {line.points.length > 1 && <polyline points={poly(line.points)} fill="none" stroke={line.color} strokeWidth={2.6} />}
        {line.points.map((point, j) => {
          const p = project(point);
          return <g key={j}><circle cx={p.x} cy={p.y} r={line.labels?.[j] ? 5 : 3.4} stroke="#111e32" />
            {line.labels?.[j] && <text className="mtl-point-label" x={p.x + 8} y={p.y - 8}>{line.labels[j]}</text>}</g>;
        })}
      </g>)}
    </svg>
    <div className="mtl-view-controls">
      <label>{pt ? 'Rotação' : 'Rotation'} <input type="range" min="-180" max="180" value={yaw} onChange={event => setYaw(+event.target.value)} /></label>
      <label>{pt ? 'Inclinação' : 'Tilt'} <input type="range" min="10" max="75" value={pitch} onChange={event => setPitch(+event.target.value)} /></label>
      <button type="button" onClick={() => { setYaw(initialView[0]); setPitch(initialView[1]); }}>{pt ? 'Restaurar vista' : 'Reset view'}</button>
    </div>
  </>;
}
