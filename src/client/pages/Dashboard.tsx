import {
  ArrowForward,
  AssignmentLate,
  CalendarToday,
  Mail,
  People,
  Report,
  TrendingUp,
  WarningAmber
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  Stack,
  Typography
} from '@mui/material';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

interface LatestHealthLog {
  symptom: string;
  severity: number;
  recorded_at: string;
}

interface CareeAnalytics {
  patient_id: number;
  patient_name: string;
  patient_email: string;
  permission_level: string;
  fingerprint_summary: string | null;
  upcoming_reminders: number;
  overdue_reminders: number;
  recent_logs_count: number;
  suspicious_emails_count: number;
  latest_health_log: LatestHealthLog | null;
}

interface Aggregates {
  total_carees: number;
  total_upcoming_reminders: number;
  total_overdue_reminders: number;
  total_recent_logs: number;
  total_suspicious_emails: number;
}

interface CareeAlert {
  patient_id: number;
  patient_name: string;
  type: 'overdue' | 'suspicious';
  message: string;
}

interface Analytics {
  carees: CareeAnalytics[];
  aggregates: Aggregates;
  alerts: CareeAlert[];
}

export default function Dashboard() {
  const { actor } = useAuth();
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!actor) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    api
      .getCarerAnalytics(actor.id)
      .then((res) => setData(res as Analytics))
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [actor]);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress />
      </Box>
    );
  }

  if (!actor) return <Typography>Please log in to view the dashboard.</Typography>;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <Typography>Failed to load analytics.</Typography>;

  const { carees, aggregates, alerts } = data;

  interface SummaryItem {
    icon: typeof People;
    label: string;
    value: number;
    highlight?: 'error' | 'warning';
  }

  const summaryItems: SummaryItem[] = [
    { icon: People, label: 'Carees', value: aggregates.total_carees },
    {
      icon: CalendarToday,
      label: 'Upcoming reminders',
      value: aggregates.total_upcoming_reminders
    },
    {
      icon: AssignmentLate,
      label: 'Overdue reminders',
      value: aggregates.total_overdue_reminders,
      highlight: aggregates.total_overdue_reminders > 0 ? 'error' : undefined
    },
    {
      icon: TrendingUp,
      label: 'Recent logs (7d)',
      value: aggregates.total_recent_logs
    },
    {
      icon: Mail,
      label: 'Suspicious emails',
      value: aggregates.total_suspicious_emails,
      highlight: aggregates.total_suspicious_emails > 0 ? 'warning' : undefined
    }
  ];

  return (
    <Box>
      <Typography variant="h1" gutterBottom>
        Good morning, {actor.name}
      </Typography>
      <Typography variant="body1" color="text.secondary" gutterBottom>
        Here are the people in your care circle.
      </Typography>

      <Grid container spacing={2} sx={{ mt: 2, mb: 4 }}>
        {summaryItems.map((item) => (
          <Grid item xs={6} sm={4} md={2.4} key={item.label}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <item.icon
                    fontSize="small"
                    color={item.highlight ? item.highlight : 'action'}
                  />
                  <Typography variant="body2" color="text.secondary">
                    {item.label}
                  </Typography>
                </Box>
                <Typography
                  variant="h4"
                  color={item.highlight ? `${item.highlight}.main` : 'text.primary'}
                >
                  {item.value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {alerts.length > 0 && (
        <Alert severity="error" sx={{ mb: 4 }}>
          <Typography variant="subtitle2" gutterBottom>
            {alerts.length} alert{alerts.length === 1 ? '' : 's'} need your attention
          </Typography>
          <Stack component="ul" spacing={0.5} sx={{ pl: 2, m: 0 }}>
            {alerts.map((alert, idx) => (
              <Box component="li" key={idx}>
                <Box
                  component={Link}
                  to={`/patient/${alert.patient_id}`}
                  sx={{ color: 'inherit', textDecoration: 'underline' }}
                >
                  {alert.patient_name}
                </Box>{' '}
                — {alert.message}
              </Box>
            ))}
          </Stack>
        </Alert>
      )}

      <Typography variant="h2" gutterBottom>
        Care circle
      </Typography>

      <Grid container spacing={3}>
        {carees.map((caree) => {
          const hasAlert =
            caree.overdue_reminders > 0 || caree.suspicious_emails_count > 0;
          return (
            <Grid item xs={12} md={4} key={caree.patient_id}>
              <Card
                sx={{
                  height: '100%',
                  borderLeft: hasAlert ? 4 : 0,
                  borderColor: hasAlert ? 'error.main' : 'transparent'
                }}
              >
                <CardActionArea
                  component={Link}
                  to={`/patient/${caree.patient_id}`}
                  sx={{ height: '100%', textAlign: 'left' }}
                >
                  <CardContent>
                    <Box display="flex" alignItems="center" gap={1} mb={1}>
                      <People color="primary" />
                      <Typography variant="h6">{caree.patient_name}</Typography>
                    </Box>

                    <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap' }}>
                      <Chip label={caree.permission_level} size="small" />
                      {caree.overdue_reminders > 0 && (
                        <Chip
                          icon={<WarningAmber />}
                          label={`${caree.overdue_reminders} overdue`}
                          size="small"
                          color="error"
                        />
                      )}
                      {caree.suspicious_emails_count > 0 && (
                        <Chip
                          icon={<Report />}
                          label={`${caree.suspicious_emails_count} suspicious`}
                          size="small"
                          color="warning"
                        />
                      )}
                    </Stack>

                    {caree.fingerprint_summary && (
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mb: 2 }}
                      >
                        {caree.fingerprint_summary}
                      </Typography>
                    )}

                    <Stack spacing={1} sx={{ mb: 2 }}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <CalendarToday fontSize="small" color="action" />
                        <Typography variant="body2">
                          {caree.upcoming_reminders} upcoming /{' '}
                          {caree.overdue_reminders} overdue
                        </Typography>
                      </Box>
                      <Box display="flex" alignItems="center" gap={1}>
                        <TrendingUp fontSize="small" color="action" />
                        <Typography variant="body2">
                          {caree.recent_logs_count} recent logs
                        </Typography>
                      </Box>
                      <Box display="flex" alignItems="center" gap={1}>
                        <Mail fontSize="small" color="action" />
                        <Typography variant="body2">
                          {caree.suspicious_emails_count} suspicious emails
                        </Typography>
                      </Box>
                      {caree.latest_health_log && (
                        <Box display="flex" alignItems="center" gap={1}>
                          <AssignmentLate fontSize="small" color="action" />
                          <Typography variant="body2">
                            Latest: {caree.latest_health_log.symptom} (
                            {caree.latest_health_log.severity}/10)
                          </Typography>
                        </Box>
                      )}
                    </Stack>

                    <Box display="flex" alignItems="center" color="primary.main" gap={0.5}>
                      <Typography variant="body2">View patient</Typography>
                      <ArrowForward fontSize="small" />
                    </Box>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
}
