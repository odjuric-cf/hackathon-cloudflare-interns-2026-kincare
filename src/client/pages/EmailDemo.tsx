import { Send, Warning } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  FormControl,
  InputLabel,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Select,
  TextField,
  Typography
} from '@mui/material';
import { useEffect, useState } from 'react';
import { api } from '../api';

interface EmailRow {
  id: number;
  sender: string;
  subject: string;
  body: string;
  received_at: string;
  suspicious: boolean;
  suspicious_reason: string | null;
}

export default function EmailDemo() {
  const [patientId, setPatientId] = useState<string>('2');
  const [sender, setSender] = useState('cardiology@stmarys.example.com');
  const [subject, setSubject] = useState('Cardiology follow-up appointment');
  const [body, setBody] = useState(
    'Dear Margaret, your cardiology follow-up has been scheduled for tomorrow at 10am in the Cardiology Department. Please bring your current medication list. Vegetarian meal options are available.'
  );
  const [result, setResult] = useState<{
    suspicious: boolean;
    facts_extracted: number;
    appointment_created: boolean;
    error?: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [emails, setEmails] = useState<EmailRow[]>([]);
  const [emailsLoading, setEmailsLoading] = useState(false);

  const loadEmails = async (id: number) => {
    setEmailsLoading(true);
    try {
      const rows = (await api.getEmails(id)) as EmailRow[];
      setEmails(rows);
    } catch (err) {
      console.error('Failed to load emails:', err);
      setEmails([]);
    } finally {
      setEmailsLoading(false);
    }
  };

  useEffect(() => {
    loadEmails(Number(patientId));
  }, [patientId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = (await api.sendInboundEmail({
        patient_id: Number(patientId),
        sender,
        subject,
        body
      })) as {
        suspicious: boolean;
        facts_extracted: number;
        appointment_created: boolean;
      };
      setResult(res);
      await loadEmails(Number(patientId));
    } catch (err) {
      setResult({
        suspicious: true,
        facts_extracted: 0,
        appointment_created: false,
        error: (err as Error).message
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h1" gutterBottom>
        Forward an email
      </Typography>
      <Typography variant="body1" color="text.secondary" gutterBottom>
        Simulate forwarding a healthcare email for AI analysis.
      </Typography>
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Box component="form" onSubmit={handleSubmit} display="flex" flexDirection="column" gap={3}>
            <FormControl fullWidth>
              <InputLabel id="patient-label">Patient</InputLabel>
              <Select
                labelId="patient-label"
                value={patientId}
                label="Patient"
                onChange={(e) => setPatientId(e.target.value)}
              >
                <MenuItem value="2">Margaret Chen</MenuItem>
                <MenuItem value="3">Harold Brown</MenuItem>
                <MenuItem value="4">Doris Wilson</MenuItem>
              </Select>
            </FormControl>
            <TextField label="Sender" value={sender} onChange={(e) => setSender(e.target.value)} fullWidth />
            <TextField label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} fullWidth />
            <TextField
              label="Body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              multiline
              rows={6}
              fullWidth
            />
            <Button
              type="submit"
              variant="contained"
              size="large"
              startIcon={<Send />}
              disabled={loading}
            >
              Analyze email
            </Button>
          </Box>
        </CardContent>
      </Card>

      {result && (
        <Alert
          severity={result.error ? 'error' : result.suspicious ? 'warning' : 'success'}
          icon={result.suspicious && !result.error ? <Warning /> : undefined}
          sx={{ mt: 3 }}
        >
          {result.error ? (
            <Typography variant="body2">{result.error}</Typography>
          ) : (
            <>
              <Typography variant="subtitle2">
                Suspicious: {result.suspicious ? 'Yes' : 'No'}
              </Typography>
              <Typography variant="body2">Facts extracted: {result.facts_extracted}</Typography>
              <Typography variant="body2">
                Appointment created: {result.appointment_created ? 'Yes' : 'No'}
              </Typography>
            </>
          )}
        </Alert>
      )}

      <Typography variant="h2" sx={{ mt: 4, mb: 2 }}>
        Recent emails
      </Typography>
      {emailsLoading ? (
        <Typography color="text.secondary">Loading emails...</Typography>
      ) : emails.length === 0 ? (
        <Typography color="text.secondary">No emails yet for this patient.</Typography>
      ) : (
        <Card>
          <List>
            {emails.map((email, index) => (
              <Box key={email.id}>
                <ListItem alignItems="flex-start">
                  <ListItemText
                    primary={
                      <Box display="flex" alignItems="center" gap={1}>
                        <Typography variant="subtitle2">{email.subject}</Typography>
                        <Chip
                          size="small"
                          label={email.suspicious ? 'Suspicious' : 'OK'}
                          color={email.suspicious ? 'error' : 'success'}
                        />
                      </Box>
                    }
                    secondary={
                      <>
                        <Typography variant="body2" color="text.secondary">
                          From: {email.sender}
                        </Typography>
                        {email.suspicious && email.suspicious_reason && (
                          <Typography variant="body2" color="error" sx={{ mt: 0.5 }}>
                            {email.suspicious_reason}
                          </Typography>
                        )}
                      </>
                    }
                  />
                </ListItem>
                {index < emails.length - 1 && <Divider component="li" />}
              </Box>
            ))}
          </List>
        </Card>
      )}
    </Box>
  );
}
