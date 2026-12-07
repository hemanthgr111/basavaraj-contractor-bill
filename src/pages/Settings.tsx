import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/context';
import type { ContractorProfile } from '../types';
import { getProfile, saveProfile, exportBackup, importBackup } from '../lib/db';

export default function SettingsPage() {
  const { t } = useI18n();
  const [p, setP] = useState<ContractorProfile | null>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { getProfile().then(setP); }, []);
  if (!p) return <div className="page">...</div>;
  const set = (k: keyof ContractorProfile, v: string) => setP({ ...p, [k]: v });

  const onSave = async () => {
    if (busy) return;
    setBusy(true); setErr('');
    try {
      await saveProfile(p);
      setMsg(t('saved'));
      setTimeout(() => setMsg(''), 2000);
    } catch {
      setErr('Could not save settings. Please try again.');
    } finally { setBusy(false); }
  };

  const onBackup = async () => {
    if (busy) return;
    setBusy(true); setErr('');
    try {
      const data = await exportBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `basavaraj-backup-${new Date().toISOString().slice(0,10)}.json`; a.click();
      URL.revokeObjectURL(url);
      setMsg(t('saved'));
      setTimeout(() => setMsg(''), 1500);
    } catch {
      setErr('Backup failed. Please try again.');
    } finally { setBusy(false); }
  };

  const onRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.json')) { setErr('Please select a valid .json backup file.'); return; }
    if (!confirm('Restore backup? This will merge/overwrite matching saved records on this device. A wrong file will be rejected. Continue?')) return;
    setBusy(true); setErr('');
    try {
      const text = await file.text();
      let data: unknown;
      try { data = JSON.parse(text); } catch { throw new Error('Invalid JSON file.'); }
      const result = await importBackup(data);
      setP(await getProfile());
      const warn = result.warnings.length ? ` Warnings: ${result.warnings.join(' ')}` : '';
      setMsg(`${t('restoreDone')} (Bills: ${result.bills}, Steel: ${result.steel}, Site: ${result.site})${warn}`);
      setTimeout(() => setMsg(''), 4500);
    } catch (err) {
      const m = err instanceof Error ? err.message : 'Invalid backup file.';
      setErr(m);
    } finally { setBusy(false); }
  };

  return (
    <div className="page">
      <h2 className="section-title">?? {t('settings')}</h2>
      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <h3 style={{ margin: '0 0 12px', color: '#78350f', fontSize: 16 }}>{t('profile')}</h3>
        <div className="grid2">
          <div className="field"><label>Contractor Name</label><input value={p.contractorName} onChange={e => set('contractorName', e.target.value)} /></div>
          <div className="field"><label>Business Name</label><input value={p.businessName} onChange={e => set('businessName', e.target.value)} /></div>
          <div className="field"><label>GSTIN</label><input value={p.gstin} onChange={e => set('gstin', e.target.value)} /></div>
          <div className="field"><label>Mobile</label><input value={p.mobile} onChange={e => set('mobile', e.target.value)} inputMode="tel" /></div>
          <div className="field" style={{ gridColumn: '1 / -1' }}><label>Address</label><textarea rows={3} value={p.address} onChange={e => set('address', e.target.value)} /></div>
        </div>
        <button className="btn btn-primary" onClick={onSave} disabled={busy}>{t('saveProfile')}</button>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <h3 style={{ margin: '0 0 12px', color: '#78350f', fontSize: 16 }}>Backup / Restore</h3>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={onBackup} disabled={busy}>? {t('backup')}</button>
          <label className="btn btn-ghost" style={{ cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.7 : 1 }}>
            ? {t('restore')}
            <input type="file" accept="application/json,.json" onChange={onRestore} disabled={busy} style={{ display: 'none' }} />
          </label>
        </div>
        <p className="muted" style={{ marginTop: 10 }}>Data is stored locally on this device (offline). Use backup to keep a copy. Restore validates the file and merges matching records; keep a backup before restoring.</p>
        {err && <div style={{ marginTop: 10, background: '#fee2e2', color: '#991b1b', padding: '10px 12px', borderRadius: 8, fontSize: 13 }}>{err}</div>}
      </div>

      {msg && <div style={{ position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)', background: '#166534', color: '#fff', padding: '10px 18px', borderRadius: 10, fontWeight: 700, zIndex: 100, maxWidth: '92vw', textAlign: 'center' }}>{msg}</div>}
    </div>
  );
}
