import { Send } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography
} from '@mui/material';
import { useState } from 'react';
import { api } from '../api';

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
        <Alert severity={result.error ? 'error' : result.suspicious ? 'warning' : 'success'} sx={{ mt: 3 }}>
          {result.error ? (
            <Typography variant="body2">{result.error}</Typography>
          ) : (
            <>
              <Typography variant="subtitle2">
                Suspicious: {result.suspicious ? 'Yes' : 'No'}
              </Typography>
              <Typography variant="body2">
                Facts extracted: {result.facts_extracted}
              </Typography>
              <Typography variant="body2">
                Appointment created: {result.appointment_created ? 'Yes' : 'No'}
              </Typography>
            </>
          )}
        </Alert>
      )}
    </Box>
  );
}
