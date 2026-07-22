import { Assignment, Description, Email, MonitorHeart } from '@mui/icons-material';
import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Grid,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Typography
} from '@mui/material';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';

interface Reminder {
  id: number;
  type: string;
  title: string;
  details: string;
  due_at: string;
  completed: boolean;
}

interface Fact {
  id: number;
  fact_type: string;
  fact_value: string;
}

interface Profile {
  name: string;
  fingerprint_summary: string;
  preferences: string;
  tier: string;
}

export default function PatientView() {
  const { patientId } = useParams<{ patientId: string }>();
  const id = Number(patientId);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [facts, setFacts] = useState<Fact[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getProfile(id) as Promise<Profile>,
      api.getReminders(id) as Promise<Reminder[]>,
      api.getSupermemory(id) as Promise<Fact[]>
    ]).then(([p, r, f]) => {
      setProfile(p);
      setReminders(r);
      setFacts(f);
      setLoading(false);
    });
  }, [id]);

  const toggleComplete = async (reminderId: number) => {
    await api.completeReminder(reminderId);
    setReminders((prev) =>
      prev.map((r) => (r.id === reminderId ? { ...r, completed: true } : r))
    );
  };

  if (loading || !profile) return <Typography>Loading patient...</Typography>;

  return (
    <Box>
      <Typography variant="h1" gutterBottom>
        {profile.name}
      </Typography>
      <Chip label={profile.tier} color="primary" sx={{ mb: 2 }} />
      <Typography variant="body1" gutterBottom>
        {profile.fingerprint_summary}
      </Typography>

      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={2}>
                <MonitorHeart color="primary" />
                <Typography variant="h6">Today</Typography>
              </Box>
              <List dense>
                {reminders.map((r) => (
                  <ListItem key={r.id}>
                    <ListItemIcon>
                      <Checkbox
                        edge="start"
                        checked={r.completed}
                        onChange={() => toggleComplete(r.id)}
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={r.title}
                      secondary={`${r.type} • ${r.details}`}
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={2}>
                <Assignment color="primary" />
                <Typography variant="h6">Supermemory</Typography>
              </Box>
              <List dense>
                {facts.slice(0, 5).map((f) => (
                  <ListItem key={f.id}>
                    <ListItemText primary={f.fact_value} secondary={f.fact_type} />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Box sx={{ mt: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Button component={Link} to={`/health-log/${id}`} variant="outlined" startIcon={<MonitorHeart />}>
          Log symptom
        </Button>
        <Button component={Link} to={`/form-assist/${id}`} variant="outlined" startIcon={<Description />}>
          Form assist
        </Button>
        <Button component={Link} to={`/export/${id}`} variant="outlined" startIcon={<Assignment />}>
          Export summary
        </Button>
        <Button component={Link} to="/email" variant="outlined" startIcon={<Email />}>
          Forward email
        </Button>
      </Box>
    </Box>
  );
}
