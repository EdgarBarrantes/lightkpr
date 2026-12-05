import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import '../index.css';
import { preloadForOffline } from '../lib/preload';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

preloadForOffline();
// The kit PDFs too, so they can be made with the network off.
setTimeout(() => void import('./pdf').catch(() => {}), 1500);
