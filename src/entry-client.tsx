import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { injectMetaTags } from './utils/meta';

// Inject meta tags on client-side navigation
const meta = (window as any).__META__;
if (meta) {
  injectMetaTags(document, meta);
}

ReactDOM.hydrateRoot(
  document.getElementById('root') as HTMLElement,
  <BrowserRouter>
    <App />
  </BrowserRouter>
); 