import { ArrowForward, CalendarToday, People } from '@mui/icons-material';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Typography
} from '@mui/material';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

interface Caree {
  patient_id: number;
  patient_name: string;
  patient_email: string;
  permission_level: string;
  reminders_total: number;
  upcoming_reminders: number;
}

export default function Dashboard() {
  const { actor } = useAuth();
  const [carees, setCarees] = useState<Caree[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!actor) return;
    api.getCareCircleForCarer(actor.id).then(async (rows: unknown[]) => {
      const enriched = await Promise.all(
        rows.map(async (r) => {
          const row = r as { patient_id: number; patient_name: string; patient_email: string; permission_level: string };
          const fp = (await api.getFingerprint(row.patient_id)) as {
            reminders_total: number;
            upcoming_reminders: number;
          };
          return {
            ...row,
            reminders_total: fp.reminders_total,
            upcoming_reminders: fp.upcoming_reminders
          };
        })
      );
      setCarees(enriched);
      setLoading(false);
    });
  }, [actor]);

  if (loading) return <Typography>Loading care circle...</Typography>;

  return (
    <Box>
      <Typography variant="h1" gutterBottom>
        Good morning, {actor?.name ?? 'Sarah'}
      </Typography>
      <Typography variant="body1" color="text.secondary" gutterBottom>
        Here are the people in your care circle.
      </Typography>
      <Grid container spacing={3} sx={{ mt: 2 }}>
        {carees.map((caree) => (
          <Grid item xs={12} md={4} key={caree.patient_id}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <People color="primary" />
                  <Typography variant="h6">{caree.patient_name}</Typography>
                </Box>
                <Chip label={caree.permission_level} size="small" sx={{ mb: 2 }} />
                <Box display="flex" alignItems="center" gap={1} mb={2}>
                  <CalendarToday fontSize="small" color="action" />
                  <Typography variant="body2">
                    {caree.upcoming_reminders} upcoming / {caree.reminders_total} total reminders
                  </Typography>
                </Box>
                <Button
                  component={Link}
                  to={`/patient/${caree.patient_id}`}
                  endIcon={<ArrowForward />}
                  fullWidth
                  variant="contained"
                >
                  View patient
                </Button>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
