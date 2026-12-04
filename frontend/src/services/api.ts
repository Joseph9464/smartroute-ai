import axios, { isAxiosError } from 'axios';
import type { Configuration, Customer, OptimizationResult } from '../workspace';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 150_000,
});

export const generateData = async (numCustomers: number) => {
  const res = await api.post(`/datasets/generate?num_customers=${numCustomers}`);
  return res.data;
};

interface ModelMetrics {
  model_name: string;
  mae: number;
  rmse: number;
  r2: number;
  training_time: number;
}

export interface ModelEvaluation {
  best_model: string;
  models: ModelMetrics[];
  test_metrics: ModelMetrics;
}

export const trainModel = async () => {
  const res = await api.post<ModelEvaluation>('/ml/train');
  return res.data;
};

export async function runWorkspace(configuration: Configuration, customers?: Customer[], signal?: AbortSignal) {
  const response = await api.post<OptimizationResult>('/optimization/workspace', {
    ...configuration, customers,
  }, { signal });
  return response.data;
}

export function errorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
      return detail.map(({ loc, msg }) => `${loc.slice(1).join(' → ')}: ${msg}`).join('. ');
    }
    return error.response ? 'The server rejected the request. Please retry.' : 'The local API is unavailable. Check that the backend is running.';
  }
  return error instanceof Error ? error.message : 'Something went wrong. Please retry.';
}
