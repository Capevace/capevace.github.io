import React from 'react';
import { hydrateRoot } from 'react-dom/client';
import App from './App';

// Hydrate the server-rendered HTML
const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

// Use hydrateRoot to attach React to the existing server-rendered HTML
hydrateRoot(
  rootElement,
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
