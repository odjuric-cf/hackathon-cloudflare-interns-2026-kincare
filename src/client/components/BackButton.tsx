import { ArrowBack } from '@mui/icons-material';
import { Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface BackButtonProps {
  to?: string;
  label?: string;
}

export default function BackButton({ to, label = 'Back' }: BackButtonProps) {
  const navigate = useNavigate();
  const { actor } = useAuth();

  const fallback =
    actor?.role === 'carer' ? '/' : actor ? `/patient/${actor.id}` : '/login';

  const handleClick = () => {
    if (to) {
      navigate(to);
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate(fallback);
  };

  return (
    <Button
      onClick={handleClick}
      startIcon={<ArrowBack />}
      variant="outlined"
      size="large"
      sx={{ mb: 2 }}
      aria-label={label}
    >
      {label}
    </Button>
  );
}
