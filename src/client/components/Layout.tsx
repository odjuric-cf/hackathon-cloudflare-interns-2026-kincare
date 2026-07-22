import { Home, LocalHospital, Logout, Mail, Person } from '@mui/icons-material';
import {
  AppBar,
  Box,
  Container,
  IconButton,
  Toolbar,
  Typography
} from '@mui/material';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }: { children: React.ReactNode }) {
  const { actor, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const onLogin = location.pathname === '/login';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="static" elevation={0} sx={{ bgcolor: 'primary.main' }}>
        <Toolbar sx={{ minHeight: 72, gap: 1 }}>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700, fontSize: '1.35rem' }}>
            KinCare
          </Typography>
          {!onLogin && actor && (
            <>
              {actor.role === 'carer' && (
                <IconButton color="inherit" component={Link} to="/" aria-label="Dashboard" size="large">
                  <Home fontSize="large" />
                </IconButton>
              )}
              <IconButton color="inherit" component={Link} to="/email" aria-label="Email demo" size="large">
                <Mail fontSize="large" />
              </IconButton>
              {actor.role === 'carer' ? (
                <IconButton color="inherit" component={Link} to="/patient/2" aria-label="Patient view" size="large">
                  <LocalHospital fontSize="large" />
                </IconButton>
              ) : (
                <IconButton
                  color="inherit"
                  component={Link}
                  to={`/patient/${actor.id}`}
                  aria-label="My view"
                  size="large"
                >
                  <Person fontSize="large" />
                </IconButton>
              )}
              <Box sx={{ ml: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body1" sx={{ textTransform: 'capitalize', fontWeight: 600 }}>
                  {actor.name} ({actor.role})
                </Typography>
                <IconButton color="inherit" onClick={handleLogout} aria-label="Switch actor" size="large">
                  <Logout fontSize="large" />
                </IconButton>
              </Box>
            </>
          )}
        </Toolbar>
      </AppBar>
      <Container maxWidth="md" sx={{ py: 4 }}>
        {children}
      </Container>
    </Box>
  );
}
