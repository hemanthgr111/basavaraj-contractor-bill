import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/context';

export default function Home() {
  const { t } = useI18n();
  return (
    <div className="page" style={{ paddingTop: 24 }}>
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <div style={{ width: 72, height: 72, borderRadius: 20, background: '#92400e', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, fontWeight: 800, marginBottom: 12 }}>B</div>
        <h1 style={{ margin: '0 0 4px', fontSize: 24, color: '#78350f' }}>{t('appTitle')}</h1>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>#196/71, Adoni Road, Karekal, Ballari</p>
      </div>

      <div style={{ display: 'grid', gap: 16, maxWidth: 520, margin: '0 auto' }}>
        <Link to="/bill/new" style={{ textDecoration: 'none' }}>
          <div className="card" style={{ padding: 24, display: 'flex', alignItems: 'center', gap: 16, borderLeft: '6px solid #d97706' }}>
            <div style={{ width: 56, height: 56, borderRadius: 14, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>📄</div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#78350f' }}>{t('createBill')}</div>
              <div className="muted" style={{ marginTop: 4 }}>{t('billInfo')}</div>
            </div>
          </div>
        </Link>

        <Link to="/steel" style={{ textDecoration: 'none' }}>
          <div className="card" style={{ padding: 24, display: 'flex', alignItems: 'center', gap: 16, borderLeft: '6px solid #78716c' }}>
            <div style={{ width: 56, height: 56, borderRadius: 14, background: '#f5f5f4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>🔩</div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#78350f' }}>{t('steelCalc')}</div>
              <div className="muted" style={{ marginTop: 4 }}>{t('steelTable')}</div>
            </div>
          </div>
        </Link>

        <Link to="/site" style={{ textDecoration: 'none' }}>
          <div className="card" style={{ padding: 24, display: 'flex', alignItems: 'center', gap: 16, borderLeft: '6px solid #059669' }}>
            <div style={{ width: 56, height: 56, borderRadius: 14, background: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>📐</div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#78350f' }}>{t('siteMeasure')}</div>
              <div className="muted" style={{ marginTop: 4 }}>{t('siteMeasureShort')}</div>
            </div>
          </div>
        </Link>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 8 }}>
          <Link to="/bills" className="btn btn-secondary" style={{ textDecoration: 'none' }}>📚 {t('history')}</Link>
          <Link to="/settings" className="btn btn-ghost" style={{ textDecoration: 'none' }}>⚙️ {t('settings')}</Link>
        </div>
      </div>

      <p className="muted" style={{ textAlign: 'center', marginTop: 40, fontSize: 12 }}>
        Mo: +91 9483381516
      </p>
    </div>
  );
}
