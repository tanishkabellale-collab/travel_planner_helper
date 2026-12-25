import { RouterProvider } from 'react-router-dom';
import { router } from './router';
import { ErrorBoundary } from '../components/ui/ErrorBoundary';
import { ThemeProvider } from '../contexts/ThemeContext';

export default function App() {
  return (
    <ThemeProvider>
      <ErrorBoundary>
        <RouterProvider router={router} />
      </ErrorBoundary>
    </ThemeProvider>
  );
}
