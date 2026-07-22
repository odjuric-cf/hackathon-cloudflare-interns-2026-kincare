import { Download } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Typography
} from '@mui/material';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';

export default function ExportPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const id = Number(patientId);
  const [format, setFormat] = useState<'pdf' | 'json'>('json');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setLoading(true);
    setError(null);
    setSummary('');
    try {
      const res = (await api.exportSummary(id, format)) as { summary: string; key: string };
      setSummary(res.summary);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h1" gutterBottom>
        Export health summary
      </Typography>
      <Typography variant="body1" color="text.secondary" gutterBottom>
        Generate a shareable summary for the doctor or caregiver.
      </Typography>
      <Card sx={{ mt: 3 }}>
        <CardContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <Box display="flex" gap={2} alignItems="center" flexWrap="wrap" mb={3}>
            <FormControl sx={{ minWidth: 150 }}>
              <InputLabel id="format-label">Format</InputLabel>
              <Select
                labelId="format-label"
                value={format}
                label="Format"
                onChange={(e) => setFormat(e.target.value as 'pdf' | 'json')}
              >
                <MenuItem value="json">JSON</MenuItem>
                <MenuItem value="pdf">PDF</MenuItem>
              </Select>
            </FormControl>
            <Button
              variant="contained"
              startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <Download />}
              onClick={submit}
              disabled={loading}
            >
              {loading ? 'Generating...' : 'Generate'}
            </Button>
          </Box>
          {summary && (
            <Box
              sx={{
                whiteSpace: 'pre-wrap',
                bgcolor: 'grey.100',
                p: 2,
                borderRadius: 1
              }}
            >
              {summary}
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
