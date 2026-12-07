import './tailwind.css';
import './assets/fonts.css';
import React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { Router } from 'wouter';
import App from './App';
import { startAnalytics } from './components/analytics';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

// GitHub Pages serves the prerendered pages as /about/index.html and
// redirects /about → /about/. The routes (and the prerendered HTML) use
// /about, so drop the trailing slash before hydrating; otherwise the first
// client render doesn't match the server HTML.
if (location.pathname.length > 1 && location.pathname.endsWith("/")) {
  history.replaceState(history.state, "", location.pathname.replace(/\/+$/, "") + location.search + location.hash);
}

hydrateRoot(
  rootElement,
  <React.StrictMode>
    <Router>
      <App />
    </Router>
  </React.StrictMode>
);

startAnalytics();
