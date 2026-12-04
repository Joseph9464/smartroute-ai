import { useState, useEffect } from 'react';
import { Database, RefreshCw } from 'lucide-react';
import { api, errorMessage, generateData } from '../services/api';
import type { Customer } from '../workspace';

const DataManagement = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchCustomers = async () => {
    const res = await api.get<{ customers: Customer[] }>('/datasets/');
    setCustomers(res.data.customers);
  };

  useEffect(() => {
    void fetchCustomers().catch(reason => setError(errorMessage(reason)));
  }, []);

  const handleGenerate = async () => {
    setLoading(true);
    setError('');
    try {
      await generateData(30);
      await fetchCustomers();
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="page-heading">
        <div><p className="eyebrow">SmartRoute AI / Workspace</p><h1>Datasets</h1><p>Generate and inspect saved synthetic customer records.</p></div>
        <div className="flex gap-3">
          <button onClick={handleGenerate} disabled={loading} className="button run-button">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Generate Synthetic Data
          </button>
        </div>
      </header>
      {error && <p className="error-message" role="alert">{error}</p>}
      <p role="status" className="sr-only">{loading ? 'Generating dataset…' : `${customers.length} records loaded`}</p>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
          <Database className="w-5 h-5 text-slate-500" />
          <h3 className="font-semibold text-slate-700">Customer Dataset Preview</h3>
          <span className="ml-auto bg-slate-200 text-slate-700 px-3 py-1 rounded-full text-xs font-bold">{customers.length} Records</span>
        </div>
        
        <div className="overflow-x-auto max-h-[600px]" tabIndex={0} role="region" aria-label="Customer dataset table">
          <table className="w-full text-left">
            <thead className="bg-slate-50 sticky top-0 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-semibold text-slate-600">ID</th>
                <th className="px-6 py-4 font-semibold text-slate-600">Latitude</th>
                <th className="px-6 py-4 font-semibold text-slate-600">Longitude</th>
                <th className="px-6 py-4 font-semibold text-slate-600">Demand</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-500">No data found. Generate a dataset first.</td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.customer_id} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-medium text-slate-700">{c.customer_id === 0 ? '0 (Depot)' : c.customer_id}</td>
                    <td className="px-6 py-3 text-slate-600">{c.latitude.toFixed(6)}</td>
                    <td className="px-6 py-3 text-slate-600">{c.longitude.toFixed(6)}</td>
                    <td className="px-6 py-3">
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm font-medium">{c.demand} units</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DataManagement;
