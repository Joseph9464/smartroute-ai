import { createContext, useContext, useState, type ReactNode } from 'react';

export interface Customer {
  customer_id: number;
  latitude: number;
  longitude: number;
  demand: number;
}

export interface Configuration {
  num_customers: number;
  seed: number;
  number_of_vehicles: number;
  vehicle_capacity: number;
  time_limit_seconds: number;
}

export const demo: Configuration = {
  num_customers: 24, seed: 42, number_of_vehicles: 3, vehicle_capacity: 130, time_limit_seconds: 2,
};

export interface VehicleRoute {
  vehicle_id: number;
  route: (Customer & { arrival_time: number })[];
  total_distance: number;
  total_time: number;
  total_demand: number;
}

export interface OptimizationResult {
  status: string;
  total_distance: number;
  total_predicted_time: number;
  improvement: number | null;
  distance_improvement: number | null;
  routes: VehicleRoute[];
  baseline_distance: number | null;
  baseline_time: number | null;
  baseline_missing_customers: number[];
  optimization_time: number;
  customer_count: number;
  travel_time_model: string;
}

export interface Run {
  result: OptimizationResult;
  configuration: Configuration;
  source: string;
}

const WorkspaceContext = createContext<{ run: Run | null; setRun: (run: Run | null) => void } | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [run, setRun] = useState<Run | null>(null);
  return <WorkspaceContext.Provider value={{ run, setRun }}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error('Workspace provider is missing.');
  return workspace;
}

export function exportRun(run: Run) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(run, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'smartroute-results.json';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
