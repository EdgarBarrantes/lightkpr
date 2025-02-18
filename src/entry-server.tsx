import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import App from './App';
import { generateMeta } from './utils/meta';

export function render(url: string, context: any) {
  const meta = generateMeta({});

  const html = ReactDOMServer.renderToString(
    <StaticRouter location={url}>
      <App />
    </StaticRouter>
  );

  return { html, meta };
} 