import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import MaintenanceView from './components/MaintenanceView';

const MAINTENANCE_MODE = false;

const shouldBypassMaintenance = (): boolean => {
  if (!MAINTENANCE_MODE) return true;
  try {
    const params = new URLSearchParams(window.location.search);
    const preview = params.get('preview');
    if (preview === '1') {
      sessionStorage.setItem('wfolio_preview', '1');
      return true;
    }
    if (preview === '0') {
      sessionStorage.removeItem('wfolio_preview');
      return false;
    }
    return sessionStorage.getItem('wfolio_preview') === '1';
  } catch {
    return false;
  }
};

const bypass = shouldBypassMaintenance();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    {bypass ? <App /> : <MaintenanceView />}
  </React.StrictMode>
);
