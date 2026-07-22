import { AutoFixHigh } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography
} from '@mui/material';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import BackButton from '../components/BackButton';

export default function FormAssistPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const id = Number(patientId);
  const [formName, setFormName] = useState('Insurance claim');
  const [transcript, setTranscript] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setOutput('');
    try {
      const res = (await api.assistForm({ patient_id: id, form_name: formName, transcript })) as {
        output: string;
      };
      setOutput(res.output);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <BackButton label="Back" />
      <Typography variant="h1" gutterBottom>
        Form assistance
      </Typography>
      <Typography variant="body1" color="text.secondary" gutterBottom>
        Auto-fill a form from the patient&rsquo;s supermemory.
      </Typography>
      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Box component="form" onSubmit={submit} display="flex" flexDirection="column" gap={3}>
                {error && <Alert severity="error">{error}</Alert>}
                <FormControl fullWidth>
                  <InputLabel id="form-label">Form</InputLabel>
                  <Select
                    labelId="form-label"
                    value={formName}
                    label="Form"
                    onChange={(e) => setFormName(e.target.value)}
                  >
                    <MenuItem value="Insurance claim">Insurance claim</MenuItem>
                    <MenuItem value="Benefits application">Benefits application</MenuItem>
                    <MenuItem value="Medical history">Medical history</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  label="Voice or typed transcript (optional)"
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  multiline
                  rows={4}
                  fullWidth
                  placeholder="I need to fill the insurance form..."
                />
                <Button
                  type="submit"
                  variant="contained"
                  startIcon={<AutoFixHigh />}
                  disabled={loading}
                >
                  {loading ? <CircularProgress size={24} color="inherit" /> : 'Generate form'}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Generated output
              </Typography>
              <Box
                sx={{
                  whiteSpace: 'pre-wrap',
                  bgcolor: 'grey.100',
                  p: 2,
                  borderRadius: 1,
                  minHeight: 200
                }}
              >
                {output || <Typography color="text.secondary">Generated form will appear here.</Typography>}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
