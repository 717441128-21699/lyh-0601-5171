import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { Layout, ProtectedRoute } from '@/components/layout';
import {
  Login,
  Dashboard,
  NotFound,
  SimulationList,
  SimulationDetail,
  CreateSimulation,
  Approvals,
  Alerts,
  Recommendations,
  ExportData,
  Settings,
  Users,
} from '@/pages';
import { useAuthStore } from '@/store';
import type { UserRole } from '../../shared/index.js';

function App() {
  const { isAuthenticated, getCurrentUser, user } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated) {
      getCurrentUser();
    }
  }, [isAuthenticated, getCurrentUser]);

  return (
    <Router>
      <Routes>
        <Route
          path="/login"
          element={
            isAuthenticated ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Login />
            )
          }
        />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />

          <Route path="dashboard" element={<Dashboard />} />

          <Route path="simulations" element={<SimulationList />} />

          <Route path="simulations/new" element={<CreateSimulation />} />

          <Route path="simulations/:id" element={<SimulationDetail />} />

          <Route
            path="approvals"
            element={
              <ProtectedRoute
                allowedRoles={[
                  'accelerator_physicist',
                  'experiment_lead',
                  'chief_scientist',
                  'admin',
                ] as UserRole[]}
              >
                <Approvals />
              </ProtectedRoute>
            }
          />

          <Route path="alerts" element={<Alerts />} />

          <Route
            path="recommendations"
            element={
              <ProtectedRoute
                allowedRoles={[
                  'accelerator_physicist',
                  'fel_physicist',
                  'chief_scientist',
                  'admin',
                ] as UserRole[]}
              >
                <Recommendations />
              </ProtectedRoute>
            }
          />

          <Route
            path="export"
            element={
              <ProtectedRoute
                allowedRoles={[
                  'fel_physicist',
                  'experiment_lead',
                  'chief_scientist',
                  'admin',
                ] as UserRole[]}
              >
                <ExportData />
              </ProtectedRoute>
            }
          />

          <Route path="settings" element={<Settings />} />

          <Route
            path="users"
            element={
              <ProtectedRoute allowedRoles={['admin'] as UserRole[]}>
                <Users />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="/404" element={<NotFound />} />

        <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
