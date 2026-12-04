import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, NavLink, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Activity, ArrowLeft, BarChart3, BrainCircuit, Database, Route as RouteIcon } from 'lucide-react';
import Landing, { Wordmark } from './pages/Landing';
import { WorkspaceProvider } from './workspace';

const Optimization = lazy(() => import('./pages/Optimization'));
const Analytics = lazy(() => import('./pages/Analytics'));
const DataManagement = lazy(() => import('./pages/DataManagement'));
const MachineLearning = lazy(() => import('./pages/MachineLearning'));

const navigation = [
  ['/dashboard', 'Route planner', RouteIcon],
  ['/analytics', 'Run analytics', BarChart3],
  ['/data', 'Datasets', Database],
  ['/ml', 'Model lab', BrainCircuit],
] as const;

function WorkspaceLayout() {
  return (
    <WorkspaceProvider>
      <div className="workspace">
        <aside className="sidebar">
          <Wordmark />
          <div className="workspace-product"><Activity size={17} /> SmartRoute AI</div>
          <nav aria-label="Workspace">
            {navigation.map(([path, label, Icon]) => (
              <NavLink key={path} to={path} className={({ isActive }) => isActive ? 'active' : ''}>
                <Icon size={18} aria-hidden="true" /> {label}
              </NavLink>
            ))}
          </nav>
          <Link className="back-link" to="/"><ArrowLeft size={16} /> Back to OptiLab</Link>
        </aside>
        <main className="workspace-main" id="main" tabIndex={-1}>
          <Suspense fallback={<p role="status">Loading workspace…</p>}><Outlet /></Suspense>
        </main>
      </div>
    </WorkspaceProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <a className="skip-link" href="#main">Skip to content</a>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route element={<WorkspaceLayout />}>
          <Route path="/dashboard" element={<Optimization />} />
          <Route path="/optimization" element={<Navigate to="/dashboard" replace />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/data" element={<DataManagement />} />
          <Route path="/ml" element={<MachineLearning />} />
        </Route>
        <Route path="*" element={<main id="main" tabIndex={-1} className="container section"><h1>Page not found</h1><Link to="/">Back to OptiLab</Link></main>} />
      </Routes>
    </BrowserRouter>
  );
}
