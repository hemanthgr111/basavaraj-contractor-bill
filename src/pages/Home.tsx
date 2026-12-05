import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/context';

export default function Home() {
  const { t } = useI18n();
  const modules = [
    { to: '/bill/new', icon: '📄', title: t('createBill'), desc: t('billInfo'), color: '#d97706', bg: '#fef3c7' },
    { to: '/steel', icon: '🔩', title: t('steelCalc'), desc: t('steelTable'), color: '#57534e', bg: '#f5f5f4' },
    { to: '/site', icon: '📐', title: t('siteMeasure'), desc: t('siteMeasureShort'), color: '#059669', bg: '#ecfdf5' },
  ];
  return (
    <div className="page" style={{ paddingTop: 24 }}>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div style={{ width: 72, height: 72, borderRadius: 20, background: '#92400e', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, fontWeight: 800, marginBottom: 12 }}>B</div>
        <h1 style={{ margin: '0 0 4px', fontSize: 24, color: '#78350f' }}>{t('appTitle')}</h1>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>#196/71, Adoni Road, Karekal, Ballari · Mo: 9483381516</p>
      </div>

      <div style={{ display: 'grid', gap: 14, maxWidth: 560, margin: '0 auto' }}>
        {modules.map(m => (
          <Link key={m.to} to={m.to} style={{ textDecoration: 'none' }}>
            <div className="card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 16, borderLeft: `6px solid ${m.color}`, minHeight: 92 }}>
              <div style={{ width: 58, height: 58, borderRadius: 16, background: m.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, flexShrink: 0 }}>{m.icon}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#78350f', lineHeight: 1.25 }}>{m.title}</div>
                <div className="muted" style={{ marginTop: 4, fontSize: 13 }}>{m.desc}</div>
              </div>
              <div style={{ color: '#a8a29e', fontSize: 22, fontWeight: 700 }}>›</div>
            </div>
          </Link>
        ))}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 6 }}>
          <Link to="/bills" className="btn btn-secondary" style={{ textDecoration: 'none', minHeight: 52 }}>📚 {t('history')}</Link>
          <Link to="/settings" className="btn btn-ghost" style={{ textDecoration: 'none', minHeight: 52 }}>⚙️ {t('settings')}</Link>
        </div>
      </div>

      <p className="muted" style={{ textAlign: 'center', marginTop: 28, fontSize: 12 }}>
        3 modules · 1 app · Offline
      </p>
    </div>
  );
}
