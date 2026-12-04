import { BarChart3, Download } from 'lucide-react';
import { Link } from 'react-router-dom';
import { exportRun, useWorkspace, type OptimizationResult } from '../workspace';

const format = (value: number | null, unit: string) => value === null ? 'Unavailable' : `${value.toFixed(1)}${unit}`;

export function RunMetrics({ result }: { result: OptimizationResult }) {
  const metrics = [
    ['Baseline distance', format(result.baseline_distance, ' km')],
    ['Optimized distance', format(result.total_distance, ' km')],
    ['Distance improvement', format(result.distance_improvement, '%')],
    ['Vehicles used', String(result.routes.length)],
  ];
  return <dl className="metrics">{metrics.map(([label, value]) => (
    <div className="panel metric" key={label}><dt>{label}</dt><dd>{value}</dd></div>
  ))}</dl>;
}

function Comparison({ title, unit, baseline, optimized, improvement }: {
  title: string; unit: string; baseline: number | null; optimized: number; improvement: number | null;
}) {
  const scale = Math.max(baseline ?? 0, optimized, 1);
  const rows = [['Nearest neighbor', baseline], ['Optimized', optimized]] as const;
  return (
    <section className="panel comparison">
      <h2>{title}</h2>
      <p>Improvement: {format(improvement, '%')}</p>
      {rows.map(([label, value]) => (
        <div className="chart-row" key={label}>
          <div><span>{label}</span><strong>{format(value, unit)}</strong></div>
          <div className="chart-track" aria-hidden="true"><div className={label === 'Optimized' ? 'optimized-bar' : ''} style={{ width: `${100 * Number(value) / scale}%` }} /></div>
        </div>
      ))}
    </section>
  );
}

export default function Analytics() {
  const { run } = useWorkspace();
  const result = run?.result;
  return (
    <div className="page-stack">
      <header className="page-heading">
        <div><p className="eyebrow">SmartRoute AI / Workspace</p><h1>Run analytics</h1><p>Compare the latest solver result with the nearest-neighbor plan.</p></div>
        {run && <button className="button outline" onClick={() => exportRun(run)}><Download size={17} /> Export JSON</button>}
      </header>
      {run && result ? <>
        <RunMetrics result={result} />
        {result.baseline_missing_customers.length > 0 && <p className="progress-message">
          The baseline left {result.baseline_missing_customers.length} stops unserved. A like-for-like comparison is unavailable.
        </p>}
        <div className="comparison-grid">
          <Comparison title="Route distance" unit=" km" baseline={result.baseline_distance} optimized={result.total_distance} improvement={result.distance_improvement} />
          <Comparison title="Predicted travel time" unit=" min" baseline={result.baseline_time} optimized={result.total_predicted_time} improvement={result.improvement} />
        </div>
        <section className="panel comparison">
          <h2>Vehicle loads</h2>
          <p>Capacity per vehicle: {run.configuration.vehicle_capacity} units</p>
          {result.routes.map(route => (
            <div className="chart-row" key={route.vehicle_id}>
              <div><span>Vehicle {route.vehicle_id + 1}</span><strong>{route.total_demand} units · {route.total_distance.toFixed(1)} km</strong></div>
              <div className="chart-track" aria-hidden="true"><div className="optimized-bar" style={{ width: `${100 * route.total_demand / run.configuration.vehicle_capacity}%` }} /></div>
            </div>
          ))}
        </section>
      </> : <div className="panel analytics-empty"><BarChart3 size={30} aria-hidden="true" /><p>Run a scenario to see its comparison and vehicle loads.</p><Link className="button run-button" to="/dashboard">Open route planner</Link></div>}
    </div>
  );
}
