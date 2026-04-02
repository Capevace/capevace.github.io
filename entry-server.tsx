import React from 'react';
import { renderToString } from 'react-dom/server';
import { Router } from 'wouter';
import App from './App';

export function render(url: string = '/') {
  return renderToString(
    <Router ssrPath={url}>
      <App />
    </Router>
  );
}

export default App;
