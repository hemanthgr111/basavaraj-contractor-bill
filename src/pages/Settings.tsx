import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/context';
import type { ContractorProfile } from '../types';
import { getProfile, saveProfile, exportBackup, importBackup } from '../lib/db';

export default function SettingsPage() {
  const { t } = useI18n();
  const [p, setP] = useState<ContractorProfile | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => { getProfile().then(setP); }, []);
  if (!p) return <div className="page">...</div>;
  const set = (k: keyof ContractorProfile, v: string) => setP({ ...p, [k]: v });

  const onSave = async () => {
    await saveProfile(p);
    setMsg(t('saved'));
    setTimeout(() => setMsg(''), 2000);
  };

  const onBackup = async () => {
    const data = await exportBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `basavaraj-backup-${new Date().toISOString().slice(0,10)}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  const onRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    try {
      const data = JSON.parse(text);
      await importBackup(data);
      setP(await getProfile());
      setMsg(t('restoreDone'));
      setTimeout(() => setMsg(''), 2500);
    } catch {
      alert('Invalid backup file');
    }
    e.target.value = '';
  };

  return (
    <div className="page">
      <h2 className="section-title">⚙️ {t('settings')}</h2>
      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <h3 style={{ margin: '0 0 12px', color: '#78350f', fontSize: 16 }}>{t('profile')}</h3>
        <div className="grid2">
          <div className="field"><label>Contractor Name</label><input value={p.contractorName} onChange={e => set('contractorName', e.target.value)} /></div>
          <div className="field"><label>Business Name</label><input value={p.businessName} onChange={e => set('businessName', e.target.value)} /></div>
          <div className="field"><label>GSTIN</label><input value={p.gstin} onChange={e => set('gstin', e.target.value)} /></div>
          <div className="field"><label>Mobile</label><input value={p.mobile} onChange={e => set('mobile', e.target.value)} /></div>
          <div className="field" style={{ gridColumn: '1 / -1' }}><label>Address</label><textarea rows={3} value={p.address} onChange={e => set('address', e.target.value)} /></div>
        </div>
        <button className="btn btn-primary" onClick={onSave}>{t('saveProfile')}</button>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <h3 style={{ margin: '0 0 12px', color: '#78350f', fontSize: 16 }}>Backup / Restore</h3>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={onBackup}>⬇ {t('backup')}</button>
          <label className="btn btn-ghost" style={{ cursor: 'pointer' }}>
            ⬆ {t('restore')}
            <input type="file" accept="application/json" onChange={onRestore} style={{ display: 'none' }} />
          </label>
        </div>
        <p className="muted" style={{ marginTop: 10 }}>Data is stored locally on this device (offline). Use backup to keep a copy.</p>
      </div>

      {msg && <div style={{ position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)', background: '#166534', color: '#fff', padding: '10px 18px', borderRadius: 10, fontWeight: 700, zIndex: 100 }}>{msg}</div>}
    </div>
  );
}
