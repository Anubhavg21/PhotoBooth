import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => {
        import('./utils/quietReminder').then(({ startQuietReminderWatch, syncReminderWithWorker }) => {
          startQuietReminderWatch();
          syncReminderWithWorker();
        });
      })
      .catch(() => {
        import('./utils/quietReminder').then(({ startQuietReminderWatch }) => {
          startQuietReminderWatch();
        });
      });
  });
} else {
  window.addEventListener('load', () => {
    import('./utils/quietReminder').then(({ startQuietReminderWatch }) => {
      startQuietReminderWatch();
    });
  });
}
