import { Navigate, Route, RouterProvider, createBrowserRouter, createMemoryRouter, createRoutesFromElements } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Make } from './pages/Make';
import { Open } from './pages/Open';
import { About } from './pages/About';
import { NotFound } from './pages/NotFound';
import { Terms } from './pages/Terms';
import { STANDALONE } from './lib/env';

const routes = createRoutesFromElements(
  <Route element={<Layout />}>
    <Route index element={<Make />} />
    <Route path="restore" element={<Open />} />
    <Route path="how-it-works" element={<About />} />
    <Route path="terms" element={<Terms />} />
    <Route path="privacy" element={<Navigate to="/terms#privacy" replace />} />
    {/* Addresses from the earlier version */}
    <Route path="light" element={<Navigate to="/" replace />} />
    <Route path="welcome" element={<Navigate to="/" replace />} />
    <Route path="security" element={<Navigate to="/how-it-works#history" replace />} />
    <Route path="faq" element={<Navigate to="/how-it-works" replace />} />
    <Route path="*" element={<NotFound />} />
  </Route>
);

// The downloaded copy runs from a file, which has no addresses to route by.
// A data router, so pages can block navigation while shares are unsaved (lib/unsaved.ts).
const router = STANDALONE ? createMemoryRouter(routes) : createBrowserRouter(routes);

export function App() {
  return <RouterProvider router={router} />;
}
