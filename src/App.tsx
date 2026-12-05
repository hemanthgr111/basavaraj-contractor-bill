import { HashRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { useI18n } from './i18n/context';
import Home from './pages/Home';
import BillForm from './pages/BillForm';
import BillsList from './pages/BillsList';
import SteelCalcPage from './pages/SteelCalc';
import SiteMeasurePage from './pages/SiteMeasure';
import SettingsPage from './pages/Settings';

function TopBar() {
  const { t, toggle, lang } = useI18n();
  const loc = useLocation();
  const isHome = loc.pathname === '/';
  return (
    <header className="no-print" style={{ background: '#92400e', color: '#fff', padding: '10px 16px', position: 'sticky', top: 0, zIndex: 50, boxShadow: '0 2px 6px rgba(0,0,0,.15)' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 12 }}>
        {!isHome && <Link to="/" style={{ color: '#fff', textDecoration: 'none', fontSize: 22, lineHeight: 1, padding: '4px 8px' }} aria-label="home">←</Link>}
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 800, fontSize: 18, letterSpacing: 0.5 }}>{t('appTitle')}</div>
          <div style={{ fontSize: 11, opacity: 0.9 }}>GSTIN: 29AVZPB5093Q2ZD</div>
        </div>
        <button onClick={toggle} className="btn btn-sm" style={{ background: '#fef3c7', color: '#78350f', minHeight: 36, padding: '6px 12px' }}>
          {lang === 'kn' ? 'English' : 'ಕನ್ನಡ'}
        </button>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <HashRouter>
      <TopBar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/bill/new" element={<BillForm />} />
        <Route path="/bill/:id" element={<BillForm />} />
        <Route path="/bills" element={<BillsList />} />
        <Route path="/steel" element={<SteelCalcPage />} />
        <Route path="/site" element={<SiteMeasurePage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </HashRouter>
  );
}
