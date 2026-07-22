import { Chat, Close, Send } from '@mui/icons-material';
import {
  Alert,
  Box,
  CircularProgress,
  Fab,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export default function Chatbot() {
  const { actor } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: 'Hi, I am KinCare Assistant. Ask me about reminders, symptoms, or care tasks.'
    }
  ]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, loading]);

  if (!actor) return null;

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = (await api.chat({
        messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        patient_id: actor.role === 'patient' ? actor.id : undefined
      })) as { reply: string };

      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Fab
        color="primary"
        aria-label={open ? 'Close chatbot' : 'Open chatbot'}
        onClick={() => setOpen((v) => !v)}
        sx={{ position: 'fixed', right: 24, bottom: 24, zIndex: 1400 }}
      >
        {open ? <Close /> : <Chat />}
      </Fab>

      {open && (
        <Paper
          elevation={8}
          sx={{
            position: 'fixed',
            right: 24,
            bottom: 96,
            width: { xs: 'calc(100vw - 32px)', sm: 380 },
            maxWidth: 420,
            height: 480,
            zIndex: 1400,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            borderRadius: 3
          }}
        >
          <Box sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', px: 2, py: 1.5 }}>
            <Typography variant="h6" sx={{ color: 'inherit', fontSize: '1.1rem' }}>
              KinCare Assistant
            </Typography>
            <Typography variant="body2" sx={{ color: 'inherit', opacity: 0.9 }}>
              Powered by Llama on Workers AI
            </Typography>
          </Box>

          <Box sx={{ flex: 1, overflowY: 'auto', p: 2, bgcolor: 'grey.50' }}>
            <Stack spacing={1.5}>
              {messages.map((m, idx) => (
                <Box
                  key={idx}
                  sx={{
                    alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '90%',
                    bgcolor: m.role === 'user' ? 'primary.main' : 'background.paper',
                    color: m.role === 'user' ? 'primary.contrastText' : 'text.primary',
                    px: 1.5,
                    py: 1,
                    borderRadius: 2,
                    border: m.role === 'assistant' ? '1px solid' : 'none',
                    borderColor: 'divider',
                    whiteSpace: 'pre-wrap'
                  }}
                >
                  <Typography variant="body2" sx={{ color: 'inherit' }}>
                    {m.content}
                  </Typography>
                </Box>
              ))}
              {loading && (
                <Box display="flex" alignItems="center" gap={1}>
                  <CircularProgress size={18} />
                  <Typography variant="body2" color="text.secondary">
                    Thinking...
                  </Typography>
                </Box>
              )}
              <div ref={bottomRef} />
            </Stack>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mx: 1.5, mb: 1 }}>
              {error}
            </Alert>
          )}

          <Box sx={{ p: 1.5, display: 'flex', gap: 1, borderTop: 1, borderColor: 'divider' }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Ask a question..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              disabled={loading}
              multiline
              maxRows={3}
            />
            <IconButton color="primary" onClick={() => void send()} disabled={loading || !input.trim()} aria-label="Send">
              <Send />
            </IconButton>
          </Box>
        </Paper>
      )}
    </>
  );
}
