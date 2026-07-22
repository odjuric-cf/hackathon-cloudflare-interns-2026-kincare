import { Home, LocalHospital, Mail } from '@mui/icons-material';
import {
  AppBar,
  Box,
  Container,
  IconButton,
  Toolbar,
  Typography
} from '@mui/material';
import { Link } from 'react-router-dom';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="static" elevation={0}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 600 }}>
            KinCare
          </Typography>
          <IconButton color="inherit" component={Link} to="/" aria-label="Dashboard">
            <Home />
          </IconButton>
          <IconButton color="inherit" component={Link} to="/email" aria-label="Email demo">
            <Mail />
          </IconButton>
          <IconButton color="inherit" component={Link} to="/patient/2" aria-label="Patient view">
            <LocalHospital />
          </IconButton>
        </Toolbar>
      </AppBar>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        {children}
      </Container>
    </Box>
  );
}
