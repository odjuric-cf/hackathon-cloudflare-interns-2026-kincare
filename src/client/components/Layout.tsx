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
      <AppBar position="static" elevation={0}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 600 }}>
            KinCare
          </Typography>
          {!onLogin && actor && (
            <>
              {actor.role === 'carer' && (
                <IconButton color="inherit" component={Link} to="/" aria-label="Dashboard">
                  <Home />
                </IconButton>
              )}
              <IconButton color="inherit" component={Link} to="/email" aria-label="Email demo">
                <Mail />
              </IconButton>
              {actor.role === 'carer' ? (
                <IconButton color="inherit" component={Link} to="/patient/2" aria-label="Patient view">
                  <LocalHospital />
                </IconButton>
              ) : (
                <IconButton
                  color="inherit"
                  component={Link}
                  to={`/patient/${actor.id}`}
                  aria-label="My view"
                >
                  <Person />
                </IconButton>
              )}
              <Box sx={{ ml: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
                  {actor.name} ({actor.role})
                </Typography>
                <IconButton color="inherit" onClick={handleLogout} aria-label="Switch actor">
                  <Logout />
                </IconButton>
              </Box>
            </>
          )}
        </Toolbar>
      </AppBar>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        {children}
      </Container>
    </Box>
  );
}
