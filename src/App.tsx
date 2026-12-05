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
      <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 10 }}>
        {!isHome && (
          <Link to="/" style={{ color: '#78350f', textDecoration: 'none', background: '#fef3c7', padding: '8px 12px', borderRadius: 10, fontWeight: 800, fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }} aria-label="home">
            <span style={{ fontSize: 16 }}>🏠</span> {t('home')}
          </Link>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: isHome ? 18 : 16, letterSpacing: 0.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t('appTitle')}</div>
          <div style={{ fontSize: 11, opacity: 0.9 }}>GSTIN: 29AVZPB5093Q2ZD</div>
        </div>
        <button onClick={toggle} className="btn btn-sm" style={{ background: '#fef3c7', color: '#78350f', minHeight: 36, padding: '6px 12px', whiteSpace: 'nowrap' }}>
          {lang === 'kn' ? 'English' : 'ಕನ್ನಡ'}
        </button>
      </div>
    </header>
  );
}

function ModuleNav() {
  const { t } = useI18n();
  const loc = useLocation();
  const items = [
    { to: '/', icon: '🏠', label: t('home'), match: (p: string) => p === '/' },
    { to: '/bill/new', icon: '📄', label: t('createBill'), match: (p: string) => p.startsWith('/bill') },
    { to: '/steel', icon: '🔩', label: t('steelCalc'), match: (p: string) => p.startsWith('/steel') },
    { to: '/site', icon: '📐', label: t('siteMeasureShort'), match: (p: string) => p.startsWith('/site') },
  ];
  return (
    <nav className="no-print" style={{ background: '#fff7ed', borderBottom: '1px solid #fed7aa', padding: '8px 10px', position: 'sticky', top: 62, zIndex: 45 }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
        {items.map(it => {
          const active = it.match(loc.pathname);
          return (
            <Link key={it.to} to={it.to} style={{ textDecoration: 'none', background: active ? '#92400e' : '#fff', color: active ? '#fff' : '#78350f', border: '1px solid ' + (active ? '#92400e' : '#fcd34d'), borderRadius: 10, padding: '8px 4px', fontSize: 12, fontWeight: 700, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, minHeight: 52, justifyContent: 'center' }}>
              <span style={{ fontSize: 18, lineHeight: 1 }}>{it.icon}</span>
              <span style={{ lineHeight: 1.15 }}>{it.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default function App() {
  return (
    <HashRouter>
      <TopBar />
      <ModuleNav />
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
