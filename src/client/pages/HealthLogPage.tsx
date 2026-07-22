import { Delete, Mic, Stop, Save } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  List,
  ListItem,
  ListItemText,
  Slider,
  TextField,
  Typography
} from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import BackButton from '../components/BackButton';

interface Log {
  id: number;
  symptom: string;
  severity: number;
  notes: string;
  recording_key?: string;
  recorded_at: string;
}

export default function HealthLogPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const id = Number(patientId);
  const [logs, setLogs] = useState<Log[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState<string | null>(null);
  const [symptom, setSymptom] = useState('');
  const [severity, setSeverity] = useState<number>(5);
  const [notes, setNotes] = useState('');
  const [recording, setRecording] = useState(false);
  const [recorder, setRecorder] = useState<MediaRecorder | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const loadLogs = () => {
    setLogsLoading(true);
    setLogsError(null);
    api
      .getHealthLogs(id)
      .then((res) => setLogs(res as Log[]))
      .catch((err) => setLogsError((err as Error).message))
      .finally(() => setLogsLoading(false));
  };

  useEffect(() => {
    loadLogs();
  }, [id]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      let mime = 'audio/webm';
      if (!MediaRecorder.isTypeSupported(mime)) {
        mime = 'audio/mp4';
        if (!MediaRecorder.isTypeSupported(mime)) {
          mime = '';
        }
      }

      const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || mime || 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        chunksRef.current = [];
      };

      mr.onerror = () => {
        setRecording(false);
        stream.getTracks().forEach((t) => t.stop());
      };

      mr.start();
      setRecorder(mr);
      setRecording(true);
      setSubmitError(null);
    } catch (err) {
      setSubmitError('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
    setRecording(false);
    setRecorder(null);
  };

  const clearRecording = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setAudioBlob(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    try {
      let recordingKey: string | undefined;
      if (audioBlob) {
        const { key } = await api.uploadRecording(id, audioBlob);
        recordingKey = key;
      }

      await api.createHealthLog({
        patient_id: id,
        symptom,
        severity,
        notes,
        recording_key: recordingKey
      });

      setSymptom('');
      setNotes('');
      setSeverity(5);
      clearRecording();
      loadLogs();
    } catch (err) {
      setSubmitError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box>
      <BackButton label="Back" />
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
              {submitError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {submitError}
                </Alert>
              )}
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

                <Box>
                  <Typography variant="body2" gutterBottom>
                    Voice note
                  </Typography>
                  {!recording && !audioUrl && (
                    <Button variant="outlined" startIcon={<Mic />} onClick={startRecording}>
                      Record
                    </Button>
                  )}
                  {recording && (
                    <Button variant="contained" color="error" startIcon={<Stop />} onClick={stopRecording}>
                      Stop recording
                    </Button>
                  )}
                  {audioUrl && (
                    <Box display="flex" alignItems="center" gap={2}>
                      <audio src={audioUrl} controls />
                      <Button variant="outlined" size="small" startIcon={<Delete />} onClick={clearRecording}>
                        Clear
                      </Button>
                    </Box>
                  )}
                </Box>

                <Button
                  type="submit"
                  variant="contained"
                  startIcon={<Save />}
                  disabled={submitting || !symptom}
                >
                  {submitting ? 'Saving...' : 'Save log'}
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
              {logsLoading ? (
                <Box display="flex" justifyContent="center" py={4}>
                  <CircularProgress />
                </Box>
              ) : logsError ? (
                <Alert severity="error">{logsError}</Alert>
              ) : (
                <List dense>
                  {logs.map((log) => (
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
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
