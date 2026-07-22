import { createTheme, type ThemeOptions } from '@mui/material/styles';

export type FontSizePref = 'normal' | 'large' | 'xlarge';

const fontScale: Record<FontSizePref, number> = {
  normal: 1,
  large: 1.2,
  xlarge: 1.4
};

export function createAppTheme(fontSize: FontSizePref = 'normal') {
  const scale = fontScale[fontSize] ?? 1;
  const options: ThemeOptions = {
    palette: {
      mode: 'light',
      primary: { main: '#0b3d91' },
      secondary: { main: '#b00020' },
      background: { default: '#f7f4ef', paper: '#ffffff' },
      text: { primary: '#121212', secondary: '#333333' },
      divider: '#1a1a1a'
    },
    typography: {
      fontFamily: 'Roboto, Arial, sans-serif',
      h1: { fontSize: `${2.2 * scale}rem`, fontWeight: 700, lineHeight: 1.2 },
      h2: { fontSize: `${1.8 * scale}rem`, fontWeight: 700, lineHeight: 1.25 },
      h3: { fontSize: `${1.4 * scale}rem`, fontWeight: 600, lineHeight: 1.3 },
      h6: { fontSize: `${1.15 * scale}rem`, fontWeight: 600 },
      body1: { fontSize: `${1.15 * scale}rem`, lineHeight: 1.55 },
      body2: { fontSize: `${1.05 * scale}rem`, lineHeight: 1.5 },
      button: { fontSize: `${1.05 * scale}rem`, fontWeight: 600 }
    },
    components: {
      MuiButton: {
        defaultProps: { size: 'large' },
        styleOverrides: {
          root: {
            textTransform: 'none',
            borderRadius: 12,
            minHeight: 52,
            minWidth: 120,
            px: 2.5,
            fontWeight: 600
          }
        }
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            minWidth: 48,
            minHeight: 48
          }
        }
      },
      MuiCheckbox: {
        styleOverrides: {
          root: {
            transform: 'scale(1.25)',
            padding: 12
          }
        }
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 16,
            boxShadow: '0 2px 10px rgba(0,0,0,0.12)',
            border: '1px solid #d8d2c8'
          }
        }
      },
      MuiChip: {
        styleOverrides: {
          root: {
            fontWeight: 600,
            height: 36
          }
        }
      },
      MuiListItem: {
        styleOverrides: {
          root: {
            minHeight: 64
          }
        }
      }
    }
  };
  return createTheme(options);
}

export const theme = createAppTheme('normal');
