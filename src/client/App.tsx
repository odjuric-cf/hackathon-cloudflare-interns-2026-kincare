import { CssBaseline, ThemeProvider } from '@mui/material';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { theme } from './theme';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import PatientView from './pages/PatientView';
import EmailDemo from './pages/EmailDemo';
import HealthLogPage from './pages/HealthLogPage';
import FormAssistPage from './pages/FormAssistPage';
import ExportPage from './pages/ExportPage';

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/patient/:patientId" element={<PatientView />} />
            <Route path="/email" element={<EmailDemo />} />
            <Route path="/health-log/:patientId" element={<HealthLogPage />} />
            <Route path="/form-assist/:patientId" element={<FormAssistPage />} />
            <Route path="/export/:patientId" element={<ExportPage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
