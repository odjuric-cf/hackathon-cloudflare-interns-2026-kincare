import { CssBaseline, ThemeProvider } from '@mui/material';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { theme } from './theme';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import PatientView from './pages/PatientView';
import EmailDemo from './pages/EmailDemo';
import HealthLogPage from './pages/HealthLogPage';
import FormAssistPage from './pages/FormAssistPage';
import ExportPage from './pages/ExportPage';

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { actor, loading } = useAuth();
  if (loading) return null;
  if (!actor) return <Navigate to="/login" replace />;
  return children;
}

function CarerRoute({ children }: { children: React.ReactNode }) {
  const { actor, loading } = useAuth();
  if (loading) return null;
  if (!actor) return <Navigate to="/login" replace />;
  if (actor.role !== 'carer' && actor.role !== 'clinician') return <Navigate to={`/patient/${actor.id}`} replace />;
  return children;
}

function PatientRoute({ children }: { children: React.ReactNode }) {
  const { actor, loading } = useAuth();
  const { patientId } = useParams<{ patientId: string }>();
  if (loading) return null;
  if (!actor) return <Navigate to="/login" replace />;
  if (actor.role === 'patient' && actor.id !== Number(patientId)) {
    return <Navigate to={`/patient/${actor.id}`} replace />;
  }
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <CarerRoute>
            <Dashboard />
          </CarerRoute>
        }
      />
      <Route
        path="/email"
        element={
          <RequireAuth>
            <EmailDemo />
          </RequireAuth>
        }
      />
      <Route
        path="/patient/:patientId"
        element={
          <PatientRoute>
            <PatientView />
          </PatientRoute>
        }
      />
      <Route
        path="/health-log/:patientId"
        element={
          <PatientRoute>
            <HealthLogPage />
          </PatientRoute>
        }
      />
      <Route
        path="/form-assist/:patientId"
        element={
          <PatientRoute>
            <FormAssistPage />
          </PatientRoute>
        }
      />
      <Route
        path="/export/:patientId"
        element={
          <PatientRoute>
            <ExportPage />
          </PatientRoute>
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider>
          <Layout>
            <AppRoutes />
          </Layout>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
