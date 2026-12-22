import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.tsx';
import './index.css';

// Register service worker only in production builds so mobile standalone apps
// never get trapped on cached dev-server HTML (/@vite/client).
if (import.meta.env.PROD) {
  registerSW({
    immediate: true,
    onNeedReload() {
      const key = 'aquaintellect-sw-reloaded';
      try {
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          window.location.reload();
        }
      } catch {
        // Ignore sessionStorage restrictions in private mobile browsers
      }
    },
    onRegisterError(err) {
      console.warn('Service worker registration skipped:', err);
    },
  });
} else if ('serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((regs) => Promise.all(regs.map((r) => r.unregister())))
    .catch(() => {
      // Ignore sandboxed iframe restrictions
    });
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
