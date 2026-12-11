import { CssBaseline, ThemeProvider, createTheme } from '@mui/material'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'

// dark mode follows the OS setting
const theme = createTheme({
  colorSchemes: {
    light: { palette: { primary: { main: '#0f766e' } } },
    dark: { palette: { primary: { main: '#5eead4' } } },
  },
  shape: { borderRadius: 10 },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </StrictMode>,
)
