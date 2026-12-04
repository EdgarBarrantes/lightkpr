import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Make } from './pages/Make';
import { Open } from './pages/Open';
import { About } from './pages/About';
import { NotFound } from './pages/NotFound';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Make />} />
          <Route path="restore" element={<Open />} />
          <Route path="how-it-works" element={<About />} />
          {/* Addresses from the earlier version */}
          <Route path="light" element={<Navigate to="/" replace />} />
          <Route path="welcome" element={<Navigate to="/" replace />} />
          <Route path="security" element={<Navigate to="/how-it-works#history" replace />} />
          <Route path="faq" element={<Navigate to="/how-it-works" replace />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
