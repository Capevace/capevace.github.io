import React from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';

// Server entry point - renders the app to a string for prerendering
export function render() {
  return renderToString(<App />);
}

export default App;
