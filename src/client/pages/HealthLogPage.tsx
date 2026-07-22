import { Save } from '@mui/icons-material';
import {
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  List,
  ListItem,
  ListItemText,
  Slider,
  TextField,
  Typography
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';

interface Log {
  id: number;
  symptom: string;
  severity: number;
  notes: string;
  recorded_at: string;
}

export default function HealthLogPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const id = Number(patientId);
  const [logs, setLogs] = useState<Log[]>([]);
  const [symptom, setSymptom] = useState('');
  const [severity, setSeverity] = useState<number>(5);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    api.getHealthLogs(id).then((res) => setLogs(res as Log[]));
  }, [id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createHealthLog({ patient_id: id, symptom, severity, notes });
    setSymptom('');
    setNotes('');
    setSeverity(5);
    api.getHealthLogs(id).then((res) => setLogs(res as Log[]));
  };

  return (
    <Box>
      <Typography variant="h1" gutterBottom>
        Health log
      </Typography>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                New entry
              </Typography>
              <Box component="form" onSubmit={submit} display="flex" flexDirection="column" gap={3}>
                <TextField
                  label="Symptom"
                  value={symptom}
                  onChange={(e) => setSymptom(e.target.value)}
                  required
                  fullWidth
                />
                <Box>
                  <Typography variant="body2" gutterBottom>
                    Severity: {severity}/10
                  </Typography>
                  <Slider
                    value={severity}
                    onChange={(_, v) => setSeverity(v as number)}
                    step={1}
                    marks
                    min={1}
                    max={10}
                    valueLabelDisplay="auto"
                  />
                </Box>
                <TextField
                  label="Notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  multiline
                  rows={3}
                  fullWidth
                />
                <Button type="submit" variant="contained" startIcon={<Save />}>
                  Save log
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recent entries
              </Typography>
              <List dense>
                {logs.map((log) => (
                  <ListItem key={log.id} divider>
                    <ListItemText
                      primary={`${log.symptom} (severity ${log.severity}/10)`}
                      secondary={`${log.notes} — ${new Date(log.recorded_at).toLocaleString()}`}
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
