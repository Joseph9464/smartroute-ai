import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, Download, FileUp, LoaderCircle, Play, RotateCcw, Route, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, errorMessage, runWorkspace } from '../services/api';
import { demo, exportRun, useWorkspace, type Configuration, type Customer } from '../workspace';
import { RouteMap } from '../components/RouteMap';
import { RunMetrics } from './Analytics';

const fields = [
  ['num_customers', 'Delivery stops', 1, 150],
  ['seed', 'Scenario seed', 0, 2147483647],
  ['number_of_vehicles', 'Available vehicles', 1, 50],
  ['vehicle_capacity', 'Capacity per vehicle', 1, 1000000],
  ['time_limit_seconds', 'Search limit (seconds)', 1, 120],
] as const;

export default function Optimization() {
  const { run, setRun } = useWorkspace();
  const [values, setValues] = useState<Configuration>(() => run?.configuration ?? demo);
  const [dataset, setDataset] = useState<{ source: string; customers: Customer[] } | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const request = useRef<AbortController>();
  useEffect(() => () => request.current?.abort(), []);

  function reset() {
    setValues(demo);
    setDataset(null);
    setError('');
  }

  async function importData(file: File) {
    setBusy('Reading dataset…');
    setError('');
    try {
      if (file.size > 256_000) throw new Error('Choose a JSON file smaller than 256 KB.');
      const data = JSON.parse(await file.text());
      const rows = Array.isArray(data) ? data : data?.customers;
      if (!Array.isArray(rows) || rows.length < 2 || rows.length > 151 ||
          rows.some(row => !row || !['customer_id', 'latitude', 'longitude', 'demand'].every(key => typeof row[key] === 'number'))) {
        throw new Error('Provide 2–151 customer records, including the depot, with numeric customer_id, latitude, longitude and demand.');
      }
      setDataset({ source: file.name, customers: rows });
    } catch (reason) {
      setError(reason instanceof SyntaxError ? 'The file contains invalid JSON.' : errorMessage(reason));
    } finally {
      setBusy('');
    }
  }

  async function loadDataset() {
    setBusy('Loading saved dataset…');
    setError('');
    try {
      const { data } = await api.get<{ customers: Customer[] }>('/datasets/');
      if (data.customers.length < 2 || data.customers.length > 151) {
        throw new Error('Generate a dataset with 1–150 delivery stops in Datasets first.');
      }
      setDataset({ source: 'Saved dataset', customers: data.customers });
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy('');
    }
  }

  async function solve(event: FormEvent) {
    event.preventDefault();
    const controller = new AbortController();
    request.current = controller;
    setError('');
    setRun(null);
    setBusy('Running route optimization…');
    try {
      const configuration = dataset
        ? { ...values, num_customers: dataset.customers.length - 1, seed: demo.seed }
        : values;
      const result = await runWorkspace(configuration, dataset?.customers, controller.signal);
      setRun({ result, configuration, source: dataset?.source ?? `Synthetic scenario · seed ${values.seed}` });
    } catch (reason) {
      if (!controller.signal.aborted) setError(errorMessage(reason));
    } finally {
      if (!controller.signal.aborted) setBusy('');
    }
  }

  return (
    <div className="page-stack planner-page">
      <header className="page-heading">
        <div><h1>Route planner</h1><p>Plan delivery routes and compare them with a nearest-neighbor baseline.</p></div>
        <div className="planner-actions">
          <button type="submit" form="route-configuration" className="button run-button" disabled={!!busy}>
            <Play size={16} aria-hidden="true" /> Run optimization
          </button>
          {run && <button className="button outline" onClick={() => exportRun(run)}><Download size={17} /> Export JSON</button>}
        </div>
      </header>
      <div className="planner-grid">
        <form id="route-configuration" className="panel settings" onSubmit={solve}>
          <div className="panel-heading"><SlidersHorizontal size={19} /><h2>Run configuration</h2></div>
          <div className="scenario">
            <strong>{dataset ? 'Imported stops' : 'Manhattan demo'}</strong>
            <p>{dataset ? `${dataset.source} · ${dataset.customers.length - 1} ${dataset.customers.length === 2 ? 'stop' : 'stops'}` : 'Seeded synthetic depot and delivery stops.'}</p>
          </div>
          <fieldset disabled={!!busy}>
            {fields.map(([name, label, min, max]) => (
              <label key={name}>{label}
                <input type="number" min={min} max={max} step="1" required
                  disabled={!!dataset && (name === 'seed' || name === 'num_customers')}
                  value={Number.isNaN(values[name]) ? '' : values[name]}
                  onChange={event => setValues({ ...values, [name]: event.target.valueAsNumber })} />
              </label>
            ))}
            <div className="dataset-actions">
              <label className="file-button"><FileUp size={16} aria-hidden="true" /> Import JSON
                <input type="file" accept=".json,application/json" onChange={event => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) void importData(file);
                }} />
              </label>
              <button type="button" className="small-action" onClick={loadDataset}>Use saved dataset</button>
              <button type="button" className="small-action" onClick={reset}><RotateCcw size={14} /> Reset demo</button>
            </div>
            <details className="import-help">
              <summary>JSON import format</summary>
              <p>Use an array of records or a JSON object with a customers array. Include a depot with customer ID 0 and zero demand.</p>
              <code>customer_id, latitude, longitude, demand</code>
            </details>
          </fieldset>
        </form>

        <div className="result-stack">
          <div role="status" className={busy ? 'progress-message' : 'sr-only'}>
            {busy ? <><LoaderCircle className="spinner" size={18} aria-hidden="true" />{busy}</> : run ? 'Optimization complete.' : ''}
          </div>
          {error && <p className="error-message" role="alert">{error}</p>}
          {run && <RunMetrics result={run.result} />}
          <section className="panel map-panel">
            <div className="map-header">
              <div><div className="panel-heading"><Route size={19} /><h2>Route network</h2></div><p>Great-circle distance · schematic route segments</p></div>
              {run && <span className="data-tag">{run.result.customer_count} {run.result.customer_count === 1 ? 'stop' : 'stops'}</span>}
            </div>
            {run ? <RouteMap routes={run.result.routes} /> : (
              <div className="map-empty">
                <Route size={33} aria-hidden="true" />
                <strong>Routes will appear here</strong>
                <span>Run optimization to generate a delivery plan.</span>
              </div>
            )}
          </section>
          {run && <section className="panel result-note">
            <div><h2>Completed run</h2><p>{run.source} · {run.result.travel_time_model} · {run.result.optimization_time.toFixed(2)} s to build costs and solve</p></div>
            <Link to="/analytics" className="text-link">View run analytics <ArrowUpRight size={17} /></Link>
          </section>}
          <p className="method-note">The solver minimizes total predicted travel time under a fixed scenario. Time estimates use a model trained on synthetic deliveries. Distance and time gains are measured separately.</p>
        </div>
      </div>
    </div>
  );
}
