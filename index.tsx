import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import MaintenanceView from './components/MaintenanceView';

const MAINTENANCE_MODE = true;

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    {MAINTENANCE_MODE ? <MaintenanceView /> : <App />}
  </React.StrictMode>
);
