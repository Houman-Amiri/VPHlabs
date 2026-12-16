import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import './i18n';
import './styles/index.css';
import { initClientSentry, Sentry } from './lib/sentry';
import { initUmamiAnalytics } from './lib/analytics';
import apiClient from './lib/axios';
import App from './App';

const isOfflinePreview = import.meta.env.VITE_OFFLINE_PREVIEW === 'true';

if (!isOfflinePreview) {
  initClientSentry();
  initUmamiAnalytics();
}

const Router = isOfflinePreview ? HashRouter : BrowserRouter;

function renderApplication() {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <Sentry.ErrorBoundary
        fallback={
          <div style={{ padding: '3rem', textAlign: 'center', fontFamily: 'sans-serif' }}>
            <h2>خطایی در نمایش صفحه رخ داد</h2>
            <p>لطفاً صفحه را بازنشانی (Refresh) نمایید.</p>
          </div>
        }
      >
        <Router>
          <App />
        </Router>
      </Sentry.ErrorBoundary>
    </React.StrictMode>
  );
}

if (isOfflinePreview) {
  void import('./lib/offlinePreview').then(({ installOfflinePreviewAdapter }) => {
    installOfflinePreviewAdapter(apiClient);
    renderApplication();
  });
} else {
  renderApplication();
}
