import { Assignment, Description, Email, History, MonitorHeart } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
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

interface HealthLog {
  id: number;
  symptom: string;
  severity: number;
  notes: string;
  recording_key?: string;
  recorded_at: string;
}

export default function PatientView() {
  const { patientId } = useParams<{ patientId: string }>();
  const id = Number(patientId);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [facts, setFacts] = useState<Fact[]>([]);
  const [logs, setLogs] = useState<HealthLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      api.getProfile(id) as Promise<Profile>,
      api.getReminders(id) as Promise<Reminder[]>,
      api.getSupermemory(id) as Promise<Fact[]>,
      api.getHealthLogs(id) as Promise<HealthLog[]>
    ])
      .then(([p, r, f, l]) => {
        setProfile(p);
        setReminders(r);
        setFacts(f);
        setLogs(l);
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [id]);

  const toggleComplete = async (reminderId: number) => {
    try {
      await api.completeReminder(reminderId);
      setReminders((prev) => prev.map((r) => (r.id === reminderId ? { ...r, completed: true } : r)));
    } catch (err) {
      setError((err as Error).message);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !profile) {
    return (
      <Box>
        <Alert severity="error">{error || 'Patient not found'}</Alert>
      </Box>
    );
  }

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

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={1} mb={2}>
                <History color="primary" />
                <Typography variant="h6">Health logs</Typography>
              </Box>
              <List dense>
                {logs.slice(0, 5).map((log) => (
                  <ListItem key={log.id} divider>
                    <ListItemText
                      primary={`${log.symptom} (severity ${log.severity}/10)`}
                      secondary={
                        <>
                          {log.notes} — {new Date(log.recorded_at).toLocaleString()}
                          {log.recording_key && (
                            <Box component="span" display="block" mt={1}>
                              <audio src={api.getRecordingUrl(log.recording_key)} controls />
                            </Box>
                          )}
                        </>
                      }
                    />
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
