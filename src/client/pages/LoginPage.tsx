import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Grid,
  Typography
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth, type Actor } from '../context/AuthContext';

export default function LoginPage() {
  const { actor, login } = useAuth();
  const navigate = useNavigate();
  const [actors, setActors] = useState<Actor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getActors()
      .then((rows) => {
        setActors((rows as Actor[]).sort((a, b) => a.name.localeCompare(b.name)));
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (actor) {
      if (actor.role === 'carer' || actor.role === 'clinician') navigate('/');
      else navigate(`/patient/${actor.id}`);
    }
  }, [actor, navigate]);

  const handleSelect = (selected: Actor) => {
    login(selected);
    if (selected.role === 'carer' || selected.role === 'clinician') navigate('/');
    else navigate(`/patient/${selected.id}`);
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Typography variant="h3" align="center" gutterBottom>
        KinCare
      </Typography>
      <Typography variant="body1" align="center" color="text.secondary" gutterBottom>
        Choose who you are today
      </Typography>
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
      <Grid container spacing={2} sx={{ mt: 4 }}>
        {actors.map((a) => (
          <Grid item xs={12} key={a.id}>
            <Card
              onClick={() => handleSelect(a)}
              sx={{
                cursor: 'pointer',
                '&:hover': { boxShadow: 4 }
              }}
            >
              <CardContent>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{ bgcolor: a.role === 'carer' ? 'primary.main' : 'success.main' }}>
                    {a.name.charAt(0)}
                  </Avatar>
                  <Box flex={1}>
                    <Typography variant="h6">{a.name}</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ textTransform: 'capitalize' }}>
                      {a.role}
                    </Typography>
                  </Box>
                  <Button variant="contained">Select</Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
