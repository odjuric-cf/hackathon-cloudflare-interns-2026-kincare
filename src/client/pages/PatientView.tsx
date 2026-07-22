import {
  Assignment,
  Description,
  Email,
  History,
  MonitorHeart,
  PhoneInTalk,
  Today
} from '@mui/icons-material';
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
  Stack,
  Typography
} from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { createAppTheme, type FontSizePref } from '../theme';
import { ThemeProvider } from '@mui/material/styles';
import BackButton from '../components/BackButton';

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

interface PatientPrefs {
  fontSize: FontSizePref;
  contactPreference?: string;
  language?: string;
}

function parsePrefs(raw: string): PatientPrefs {
  try {
    const parsed = JSON.parse(raw) as Partial<PatientPrefs>;
    const fontSize =
      parsed.fontSize === 'xlarge' || parsed.fontSize === 'large' || parsed.fontSize === 'normal'
        ? parsed.fontSize
        : 'large';
    return {
      fontSize,
      contactPreference: parsed.contactPreference,
      language: parsed.language
    };
  } catch {
    return { fontSize: 'large' };
  }
}

function isDueToday(dueAt: string): boolean {
  const due = new Date(dueAt);
  if (Number.isNaN(due.getTime())) return false;
  const now = new Date();
  return (
    due.getFullYear() === now.getFullYear() &&
    due.getMonth() === now.getMonth() &&
    due.getDate() === now.getDate()
  );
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

  const prefs = useMemo(
    () => (profile ? parsePrefs(profile.preferences) : { fontSize: 'large' as FontSizePref }),
    [profile]
  );
  const patientTheme = useMemo(() => createAppTheme(prefs.fontSize), [prefs.fontSize]);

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
        <CircularProgress size={48} />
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

  const todayReminders = reminders.filter((r) => !r.completed && isDueToday(r.due_at));
  const openReminders = reminders.filter((r) => !r.completed);
  const displayReminders = todayReminders.length > 0 ? todayReminders : openReminders.slice(0, 4);

  return (
    <ThemeProvider theme={patientTheme}>
      <Box>
        <BackButton label="Back" />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }} mb={1}>
          <Typography variant="h1">{profile.name}</Typography>
          <Chip label={profile.tier} color="primary" />
        </Stack>

        {prefs.contactPreference && (
          <Chip
            icon={<PhoneInTalk />}
            label={`Prefers contact: ${prefs.contactPreference}`}
            sx={{ mb: 2, mr: 1 }}
            variant="outlined"
          />
        )}
        <Chip
          label={`Text size: ${prefs.fontSize}`}
          sx={{ mb: 2 }}
          variant="outlined"
        />

        <Typography variant="body1" gutterBottom sx={{ maxWidth: 720 }}>
          {profile.fingerprint_summary}
        </Typography>

        <Card
          sx={{
            mt: 3,
            mb: 3,
            bgcolor: 'primary.main',
            color: 'primary.contrastText'
          }}
        >
          <CardContent>
            <Box display="flex" alignItems="center" gap={1} mb={2}>
              <Today fontSize="large" />
              <Typography variant="h2" sx={{ color: 'inherit' }}>
                Today&apos;s reminders
              </Typography>
            </Box>
            {displayReminders.length === 0 ? (
              <Typography variant="body1">Nothing due right now. You are all set.</Typography>
            ) : (
              <List>
                {displayReminders.map((r) => (
                  <ListItem
                    key={r.id}
                    sx={{
                      bgcolor: 'rgba(255,255,255,0.12)',
                      borderRadius: 2,
                      mb: 1.5
                    }}
                  >
                    <ListItemIcon>
                      <Checkbox
                        edge="start"
                        checked={r.completed}
                        onChange={() => toggleComplete(r.id)}
                        sx={{ color: 'white', '&.Mui-checked': { color: 'white' } }}
                        inputProps={{ 'aria-label': `Complete ${r.title}` }}
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={r.title}
                      secondary={`${r.type} • ${r.details}`}
                      primaryTypographyProps={{ fontWeight: 700, color: 'inherit' }}
                      secondaryTypographyProps={{ color: 'rgba(255,255,255,0.9)' }}
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </CardContent>
        </Card>

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={1} mb={2}>
                  <Assignment color="primary" fontSize="large" />
                  <Typography variant="h3">Key facts</Typography>
                </Box>
                <List dense>
                  {facts.slice(0, 4).map((f) => (
                    <ListItem key={f.id}>
                      <ListItemText primary={f.fact_value} secondary={f.fact_type} />
                    </ListItem>
                  ))}
                  {facts.length === 0 && (
                    <ListItem>
                      <ListItemText primary="No facts stored yet." />
                    </ListItem>
                  )}
                </List>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={1} mb={2}>
                  <History color="primary" fontSize="large" />
                  <Typography variant="h3">Recent health</Typography>
                </Box>
                <List dense>
                  {logs.slice(0, 3).map((log) => (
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
                  {logs.length === 0 && (
                    <ListItem>
                      <ListItemText primary="No health logs yet." />
                    </ListItem>
                  )}
                </List>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 4 }}>
          <Button
            component={Link}
            to={`/health-log/${id}`}
            variant="contained"
            size="large"
            startIcon={<MonitorHeart />}
          >
            Log a symptom
          </Button>
          <Button
            component={Link}
            to={`/form-assist/${id}`}
            variant="outlined"
            size="large"
            startIcon={<Description />}
          >
            Fill a form
          </Button>
          <Button
            component={Link}
            to={`/export/${id}`}
            variant="outlined"
            size="large"
            startIcon={<Assignment />}
          >
            Export summary
          </Button>
          <Button component={Link} to="/email" variant="outlined" size="large" startIcon={<Email />}>
            Forward email
          </Button>
        </Stack>
      </Box>
    </ThemeProvider>
  );
}
