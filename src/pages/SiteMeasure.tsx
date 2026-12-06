import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n/context';
import type { SiteMeasurement, ContractorProfile, MaterialRow } from '../types';
import { uid, todayISO } from '../lib/defaults';
import { round2, round3 } from '../lib/calc';
import { getAllSite, saveSite, deleteSite, getProfile } from '../lib/db';
import { pdf } from '@react-pdf/renderer';
import { SitePdfDoc } from '../components/SitePdf';

const defaultMaterials = (): MaterialRow[] => [
  { id: uid(), name: 'Cement', nameKn: 'ಸಿಮೆಂಟ್', unit: 'Bags', available: 0, issued: 0, consumed: 0 },
  { id: uid(), name: 'Sand', nameKn: 'ಮರಳು', unit: 'Ton', available: 0, issued: 0, consumed: 0 },
  { id: uid(), name: '20mm Stone', nameKn: '20ಮಿಮೀ ಕಲ್ಲು', unit: 'Ton', available: 0, issued: 0, consumed: 0 },
  { id: uid(), name: 'Steel 8mm', nameKn: 'ಕಬ್ಬಿಣ 8ಮಿಮೀ', unit: 'Kg', available: 0, issued: 0, consumed: 0 },
  { id: uid(), name: 'Steel 10mm', nameKn: 'ಕಬ್ಬಿಣ 10ಮಿಮೀ', unit: 'Kg', available: 0, issued: 0, consumed: 0 },
  { id: uid(), name: 'Steel 12mm', nameKn: 'ಕಬ್ಬಿಣ 12ಮಿಮೀ', unit: 'Kg', available: 0, issued: 0, consumed: 0 },
  { id: uid(), name: 'Steel 16mm', nameKn: 'ಕಬ್ಬಿಣ 16ಮಿಮೀ', unit: 'Kg', available: 0, issued: 0, consumed: 0 },
];

const newMeasurement = (): SiteMeasurement => ({
  id: uid(), projectName: '', customerName: '', date: todayISO(), location: '',
  dressing: [{ id: uid(), description: 'Dressing', length: 0, width: 0 }],
  pcc: [{ id: uid(), description: 'PCC', length: 0, width: 0, thickness: 0 }],
  rcc: [{ id: uid(), component: 'Raft', length: 0, width: 0, height: 0, number: 1 }],
  shuttering: [{ id: uid(), description: 'Shuttering', length: 0, height: 0, number: 1 }],
  steelWork: [{ id: uid(), type: 'Main bar', length: 0, numBars: 0, numSets: 1, weightFactor: 0 }],
  pocket: [{ id: uid(), description: 'Pocket Fixing', numPockets: 0, qtyPerPocket: 1 }],
  materials: defaultMaterials(),
  reportItems: [],
  notes: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
});


const WORK_OPTIONS = ['Excavation','Dressing','PCC','RCC','Dismantling','Shuttering','Brick Work','Plastering','Pole Fixing','Reinforcement Steel','Soling','Insert Plate Fixing','Windows Fixing','Doors Fixing','Ventilator Fixing','Channel Fixing','Backfilling','Earth Forming','Whitewash','Pocket Fixing'];
const UNIT_OPTIONS = ['Nos','Kg','MT','CFT','Cum','Sqft','Sqm','Rft','Bags','Trips','Lumpsum'];

function NumInput({ value, onValue, width, min }: { value: number; onValue: (v: number) => void; width?: number; min?: number }) {
  const [text, setText] = useState<string>(() => (value === 0 ? '' : String(value)));
  const focusedRef = useRef(false);
  const lastSent = useRef<number>(value);

  // Sync displayed text from parent ONLY when not focused (e.g. load/reset/external change).
  useEffect(() => {
    if (focusedRef.current) return;
    if (Object.is(lastSent.current, value)) return;
    setText(value === 0 ? '' : String(value));
    lastSent.current = value;
  }, [value]);

  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      enterKeyHint="done"
      value={text}
      onFocus={() => { focusedRef.current = true; }}
      onBlur={() => {
        focusedRef.current = false;
        const raw = text.trim();
        const v = raw === '' || raw === '.' ? 0 : parseFloat(raw);
        const safe = Number.isFinite(v) ? v : 0;
        lastSent.current = safe;
        onValue(safe);
        setText(safe === 0 ? '' : String(safe));
      }}
      onChange={e => {
        const raw = e.target.value.replace(/,/g, '.');
        // allow only digits with at most one decimal point (also allow in-progress "12.")
        if (raw !== '' && !/^\d*\.?\d*$/.test(raw)) return;
        setText(raw); // keep exactly what user typed
        if (raw === '' || raw === '.') {
          lastSent.current = 0;
          onValue(0);
          return;
        }
        if (raw.endsWith('.')) {
          // show "12." but don't parse incomplete decimal yet
          return;
        }
        const v = parseFloat(raw);
        if (Number.isFinite(v) && (min === undefined || v >= min)) {
          lastSent.current = v;
          onValue(v);
        }
      }}
      style={{ width: width || 90, textAlign: 'right' }}
    />
  );
}

function DescSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const isPreset = WORK_OPTIONS.includes(value);
  const mode = value === '' ? 'preset' : (isPreset ? 'preset' : 'other');
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
      <select
        value={mode === 'other' ? '__other__' : value}
        onChange={e => { const v = e.target.value; if (v === '__other__') onChange(' '); else onChange(v); }}
        style={{ minWidth: 120, flex: mode === 'other' ? '0 0 110px' : 1 }}
      >
        <option value="">--</option>
        {WORK_OPTIONS.map(w => <option key={w} value={w}>{w}</option>)}
        <option value="__other__">Other</option>
      </select>
      {mode === 'other' && (
        <input value={value === ' ' ? '' : value} onChange={e => onChange(e.target.value || ' ')} placeholder="Custom" style={{ minWidth: 100, flex: 1 }} />
      )}
    </div>
  );
}

function UnitSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const isPreset = UNIT_OPTIONS.includes(value);
  const mode = value === '' ? 'preset' : (isPreset ? 'preset' : 'other');
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
      <select
        value={mode === 'other' ? '__other__' : value}
        onChange={e => { const v = e.target.value; if (v === '__other__') onChange(' '); else onChange(v); }}
        style={{ width: mode === 'other' ? 72 : 90 }}
      >
        <option value="">--</option>
        {UNIT_OPTIONS.map(u => <option key={u} value={u}>{u}</option>)}
        <option value="__other__">Other</option>
      </select>
      {mode === 'other' && (
        <input value={value === ' ' ? '' : value} onChange={e => onChange(e.target.value || ' ')} placeholder="Unit" style={{ width: 70 }} />
      )}
    </div>
  );
}
const n = (v: any) => { const x = parseFloat(v); return isFinite(x) ? x : 0; };


export default function SiteMeasurePage() {
  const { t, lang } = useI18n();
  const nav = useNavigate();
  const [m, setM] = useState<SiteMeasurement>(newMeasurement());
  const [profile, setProfile] = useState<ContractorProfile | null>(null);
  const [saved, setSaved] = useState<SiteMeasurement[]>([]);
  const [msg, setMsg] = useState('');
  const [tab, setTab] = useState<'measure' | 'material' | 'report'>('measure');

  const loadSaved = async () => setSaved(await getAllSite());
  useEffect(() => { getProfile().then(setProfile); loadSaved(); }, []);

  const set = (patch: Partial<SiteMeasurement>) => setM(prev => ({ ...prev, ...patch }));

  // --- calculations ---
  const dressingRows = m.dressing.map(r => ({ ...r, area: round3(n(r.length) * n(r.width)) }));
  const dressingTotal = round3(dressingRows.reduce((s, r) => s + r.area, 0));
  const pccRows = m.pcc.map(r => ({ ...r, volume: round3(n(r.length) * n(r.width) * n(r.thickness)) }));
  const pccTotal = round3(pccRows.reduce((s, r) => s + r.volume, 0));
  const rccRows = m.rcc.map(r => ({ ...r, volume: round3(n(r.length) * n(r.width) * n(r.height) * n(r.number)) }));
  const rccTotal = round3(rccRows.reduce((s, r) => s + r.volume, 0));
  const shutRows = m.shuttering.map(r => ({ ...r, area: round3(n(r.length) * n(r.height) * n(r.number)) }));
  const shutTotal = round3(shutRows.reduce((s, r) => s + r.area, 0));
  const steelRows = m.steelWork.map(r => ({ ...r, weight: round2(n(r.length) * n(r.numBars) * n(r.numSets) * n(r.weightFactor)) }));
  const steelTotal = round2(steelRows.reduce((s, r) => s + r.weight, 0));
  const pocketRows = m.pocket.map(r => ({ ...r, total: round2(n(r.numPockets) * n(r.qtyPerPocket)) }));
  const pocketTotal = round2(pocketRows.reduce((s, r) => s + r.total, 0));

  const materialRows = m.materials.map(r => ({ ...r, balance: round2(n(r.available) - n(r.consumed)) }));
  const reportRows = m.reportItems.map(r => ({ ...r, amount: round2(n(r.quantity) * n(r.rate)) }));
  const reportTotal = round2(reportRows.reduce((s, r) => s + r.amount, 0));

  // --- generic list helpers ---
  function upd<T extends { id: string }>(list: T[], id: string, patch: Partial<T>): T[] { return list.map(x => x.id === id ? { ...x, ...patch } : x); }
  function del<T extends { id: string }>(list: T[], id: string): T[] { const r = list.filter(x => x.id !== id); return r.length ? r : list; }

  const addReport = (description: string, unit: string, quantity: number) => {
    if (!(quantity > 0)) { alert('Quantity is 0'); return; }
    set({ reportItems: [...m.reportItems, { id: uid(), description, unit, quantity: round3(quantity), rate: 0 }] });
    setMsg(t('addToSiteReport'));
    setTimeout(() => setMsg(''), 1500);
  };

  const onSave = async () => {
    const doc = { ...m, updatedAt: new Date().toISOString() };
    await saveSite(doc); setM(doc); loadSaved();
    setMsg(t('measurementSaved')); setTimeout(() => setMsg(''), 2000);
  };
  const onLoad = (s: SiteMeasurement) => { setM({ ...newMeasurement(), ...s, materials: s.materials?.length ? s.materials : defaultMaterials() }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const onDeleteSaved = async (id: string) => { if (!confirm(t('confirmDelete'))) return; await deleteSite(id); loadSaved(); };
  const onNew = () => setM(newMeasurement());

  const onAddReportToBill = () => {
    const items = m.reportItems.filter(r => n(r.quantity) > 0 || n(r.rate) > 0);
    if (!items.length) { alert(t('noData')); return; }
    localStorage.setItem('site_to_bill', JSON.stringify({ projectName: m.projectName, customerName: m.customerName, items }));
    nav('/bill/new');
  };

  const makePdf = async () => { if (!profile) return null; return await pdf(<SitePdfDoc m={m} profile={profile} />).toBlob(); };
  const onPreview = async () => { const b = await makePdf(); if (!b) return; window.open(URL.createObjectURL(b), '_blank'); };
  const onDownload = async () => { const b = await makePdf(); if (!b) return; const url = URL.createObjectURL(b); const a = document.createElement('a'); a.href = url; a.download = `Site-${m.projectName || 'measurement'}.pdf`; a.click(); URL.revokeObjectURL(url); };



  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <h2 className="section-title" style={{ margin: 0 }}>📐 {t('siteMeasure')}</h2>
        <button className="btn btn-ghost btn-sm" onClick={onNew}>{t('newMeasurement')}</button>
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div className="grid2">
          <div className="field"><label>{t('projectName')}</label><input value={m.projectName} onChange={e => set({ projectName: e.target.value })} /></div>
          <div className="field"><label>{t('customerName')}</label><input value={m.customerName} onChange={e => set({ customerName: e.target.value })} /></div>
          <div className="field"><label>{t('location')}</label><input value={m.location} onChange={e => set({ location: e.target.value })} /></div>
          <div className="field"><label>{t('measurementDate')}</label><input type="date" value={m.date} onChange={e => set({ date: e.target.value })} /></div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button onClick={() => setTab('measure')} className="btn btn-sm" style={{ flex: 1, background: tab === 'measure' ? '#92400e' : '#fff', color: tab === 'measure' ? '#fff' : '#78350f', border: '2px solid #92400e' }}>{t('siteMeasureShort')}</button>
        <button onClick={() => setTab('material')} className="btn btn-sm" style={{ flex: 1, background: tab === 'material' ? '#92400e' : '#fff', color: tab === 'material' ? '#fff' : '#78350f', border: '2px solid #92400e' }}>{t('materialStock')}</button>
        <button onClick={() => setTab('report')} className="btn btn-sm" style={{ flex: 1, background: tab === 'report' ? '#92400e' : '#fff', color: tab === 'report' ? '#fff' : '#78350f', border: '2px solid #92400e' }}>{t('siteReport')}</button>
      </div>

      {tab === 'measure' && (<>
        {/* Dressing */}
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ margin: '0 0 8px', color: '#78350f' }}>A. {t('dressing')} <span className="muted">({t('formula')}: L × W = m²)</span></h3>
          <div className="table-wrap"><table>
            <thead><tr><th>{t('slNo')}</th><th>{t('description')}</th><th className="num">{t('length')}</th><th className="num">{t('width')}</th><th className="num">{t('area')}</th><th></th></tr></thead>
            <tbody>
              {dressingRows.map((r, i) => (
                <tr key={r.id}>
                  <td>{i+1}</td>
                  <td><input value={r.description} onChange={e => set({ dressing: upd(m.dressing, r.id, { description: e.target.value }) })} /></td>
                  <td className="num"><NumInput value={r.length} onValue={v => set({ dressing: upd(m.dressing, r.id, { length: v }) })} /></td>
                  <td className="num"><NumInput value={r.width} onValue={v => set({ dressing: upd(m.dressing, r.id, { width: v }) })} /></td>
                  <td className="num" style={{ fontWeight: 700 }}>{r.area.toFixed(3)}</td>
                  <td><button className="btn btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => set({ dressing: del(m.dressing, r.id) })}>✕</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => set({ dressing: [...m.dressing, { id: uid(), description: 'Dressing', length: 0, width: 0 }] })}>+ {t('addRow')}</button>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><b>{t('total')}: {dressingTotal.toFixed(3)} m²</b><button className="btn btn-ghost btn-sm" onClick={() => addReport('Dressing', 'M²', dressingTotal)}>{t('addToSiteReport')}</button></div>
          </div>
        </div>

        {/* PCC */}
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ margin: '0 0 8px', color: '#78350f' }}>B. {t('pcc')} <span className="muted">({t('formula')}: L × W × T = m³)</span></h3>
          <div className="table-wrap"><table>
            <thead><tr><th>{t('slNo')}</th><th>{t('description')}</th><th className="num">{t('length')}</th><th className="num">{t('width')}</th><th className="num">{t('thickness')}</th><th className="num">{t('volume')}</th><th></th></tr></thead>
            <tbody>
              {pccRows.map((r, i) => (
                <tr key={r.id}>
                  <td>{i+1}</td>
                  <td><input value={r.description} onChange={e => set({ pcc: upd(m.pcc, r.id, { description: e.target.value }) })} /></td>
                  <td className="num"><NumInput value={r.length} onValue={v => set({ pcc: upd(m.pcc, r.id, { length: v }) })} /></td>
                  <td className="num"><NumInput value={r.width} onValue={v => set({ pcc: upd(m.pcc, r.id, { width: v }) })} /></td>
                  <td className="num"><NumInput value={r.thickness} onValue={v => set({ pcc: upd(m.pcc, r.id, { thickness: v }) })} /></td>
                  <td className="num" style={{ fontWeight: 700 }}>{r.volume.toFixed(3)}</td>
                  <td><button className="btn btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => set({ pcc: del(m.pcc, r.id) })}>✕</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => set({ pcc: [...m.pcc, { id: uid(), description: 'PCC', length: 0, width: 0, thickness: 0 }] })}>+ {t('addRow')}</button>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><b>{t('total')}: {pccTotal.toFixed(3)} m³</b><button className="btn btn-ghost btn-sm" onClick={() => addReport('PCC', 'M³', pccTotal)}>{t('addToSiteReport')}</button></div>
          </div>
        </div>

        {/* RCC */}
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ margin: '0 0 8px', color: '#78350f' }}>C. {t('rcc')} <span className="muted">({t('formula')}: L × W × H × Nos = m³)</span></h3>
          <div className="table-wrap"><table>
            <thead><tr><th>{t('slNo')}</th><th>{t('component')}</th><th className="num">{t('length')}</th><th className="num">{t('width')}</th><th className="num">{t('height')}</th><th className="num">{t('nos')}</th><th className="num">{t('volume')}</th><th></th></tr></thead>
            <tbody>
              {rccRows.map((r, i) => (
                <tr key={r.id}>
                  <td>{i+1}</td>
                  <td>
                    <select value={r.component} onChange={e => set({ rcc: upd(m.rcc, r.id, { component: e.target.value }) })}>
                      {['Raft','Pedestal','Column','Beam','Slab','Other'].map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </td>
                  <td className="num"><NumInput value={r.length} onValue={v => set({ rcc: upd(m.rcc, r.id, { length: v }) })} /></td>
                  <td className="num"><NumInput value={r.width} onValue={v => set({ rcc: upd(m.rcc, r.id, { width: v }) })} /></td>
                  <td className="num"><NumInput value={r.height} onValue={v => set({ rcc: upd(m.rcc, r.id, { height: v }) })} /></td>
                  <td className="num"><NumInput value={r.number} onValue={v => set({ rcc: upd(m.rcc, r.id, { number: v }) })} width={70} /></td>
                  <td className="num" style={{ fontWeight: 700 }}>{r.volume.toFixed(3)}</td>
                  <td><button className="btn btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => set({ rcc: del(m.rcc, r.id) })}>✕</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => set({ rcc: [...m.rcc, { id: uid(), component: 'Column', length: 0, width: 0, height: 0, number: 1 }] })}>+ {t('addRow')}</button>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><b>{t('total')}: {rccTotal.toFixed(3)} m³</b><button className="btn btn-ghost btn-sm" onClick={() => addReport('RCC', 'M³', rccTotal)}>{t('addToSiteReport')}</button></div>
          </div>
        </div>
        {/* Shuttering */}
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ margin: '0 0 8px', color: '#78350f' }}>D. {t('shuttering')} <span className="muted">({t('formula')}: L × H × Nos = m²)</span></h3>
          <div className="table-wrap"><table>
            <thead><tr><th>{t('slNo')}</th><th>{t('description')}</th><th className="num">{t('length')}</th><th className="num">{t('height')}</th><th className="num">{t('nos')}</th><th className="num">{t('area')}</th><th></th></tr></thead>
            <tbody>
              {shutRows.map((r, i) => (
                <tr key={r.id}>
                  <td>{i+1}</td>
                  <td><input value={r.description} onChange={e => set({ shuttering: upd(m.shuttering, r.id, { description: e.target.value }) })} /></td>
                  <td className="num"><NumInput value={r.length} onValue={v => set({ shuttering: upd(m.shuttering, r.id, { length: v }) })} /></td>
                  <td className="num"><NumInput value={r.height} onValue={v => set({ shuttering: upd(m.shuttering, r.id, { height: v }) })} /></td>
                  <td className="num"><NumInput value={r.number} onValue={v => set({ shuttering: upd(m.shuttering, r.id, { number: v }) })} width={70} /></td>
                  <td className="num" style={{ fontWeight: 700 }}>{r.area.toFixed(3)}</td>
                  <td><button className="btn btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => set({ shuttering: del(m.shuttering, r.id) })}>✕</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => set({ shuttering: [...m.shuttering, { id: uid(), description: 'Shuttering', length: 0, height: 0, number: 1 }] })}>+ {t('addRow')}</button>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><b>{t('total')}: {shutTotal.toFixed(3)} m²</b><button className="btn btn-ghost btn-sm" onClick={() => addReport('Shuttering', 'M²', shutTotal)}>{t('addToSiteReport')}</button></div>
          </div>
        </div>

        {/* Steel work */}
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ margin: '0 0 8px', color: '#78350f' }}>E. {t('steelWork')} <span className="muted">({t('formula')}: L × Bars × Sets × Factor = kg)</span></h3>
          <div className="table-wrap"><table>
            <thead><tr><th>{t('slNo')}</th><th>{t('steelType')}</th><th className="num">{t('length')}</th><th className="num">{t('numBars')}</th><th className="num">{t('numSets')}</th><th className="num">{t('weightFactor')}</th><th className="num">{t('totalKg')}</th><th></th></tr></thead>
            <tbody>
              {steelRows.map((r, i) => (
                <tr key={r.id}>
                  <td>{i+1}</td>
                  <td>
                    <input list="steel-types" value={r.type} onChange={e => set({ steelWork: upd(m.steelWork, r.id, { type: e.target.value }) })} />
                  </td>
                  <td className="num"><NumInput value={r.length} onValue={v => set({ steelWork: upd(m.steelWork, r.id, { length: v }) })} /></td>
                  <td className="num"><NumInput value={r.numBars} onValue={v => set({ steelWork: upd(m.steelWork, r.id, { numBars: v }) })} width={70} /></td>
                  <td className="num"><NumInput value={r.numSets} onValue={v => set({ steelWork: upd(m.steelWork, r.id, { numSets: v }) })} width={70} /></td>
                  <td className="num"><NumInput value={r.weightFactor} onValue={v => set({ steelWork: upd(m.steelWork, r.id, { weightFactor: v }) })} /></td>
                  <td className="num" style={{ fontWeight: 700 }}>{r.weight.toFixed(2)}</td>
                  <td><button className="btn btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => set({ steelWork: del(m.steelWork, r.id) })}>✕</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <datalist id="steel-types">
            {['Main bar','Vertical bar','Stirrup','Ring','Link bar','Distribution bar','Extra bar'].map(x => <option key={x} value={x} />)}
          </datalist>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => set({ steelWork: [...m.steelWork, { id: uid(), type: 'Main bar', length: 0, numBars: 0, numSets: 1, weightFactor: 0 }] })}>+ {t('addRow')}</button>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><b>{t('total')}: {steelTotal.toFixed(2)} kg</b><button className="btn btn-ghost btn-sm" onClick={() => addReport('Steel', 'Kg', steelTotal)}>{t('addToSiteReport')}</button></div>
          </div>
          <p className="muted" style={{ marginTop: 8 }}>{t('weightFactor')}: 6mm=0.222, 8mm=0.395, 10mm=0.617, 12mm=0.889, 16mm=1.58, 20mm=2.469 (kg/m)</p>
        </div>

        {/* Pocket Fixing */}
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ margin: '0 0 8px', color: '#78350f' }}>F. {t('pocketFixing')} <span className="muted">({t('formula')}: Pockets × Qty)</span></h3>
          <div className="table-wrap"><table>
            <thead><tr><th>{t('slNo')}</th><th>{t('description')}</th><th className="num">{t('numPockets')}</th><th className="num">{t('qtyPerPocket')}</th><th className="num">{t('total')}</th><th></th></tr></thead>
            <tbody>
              {pocketRows.map((r, i) => (
                <tr key={r.id}>
                  <td>{i+1}</td>
                  <td><input value={r.description} onChange={e => set({ pocket: upd(m.pocket, r.id, { description: e.target.value }) })} /></td>
                  <td className="num"><NumInput value={r.numPockets} onValue={v => set({ pocket: upd(m.pocket, r.id, { numPockets: v }) })} /></td>
                  <td className="num"><NumInput value={r.qtyPerPocket} onValue={v => set({ pocket: upd(m.pocket, r.id, { qtyPerPocket: v }) })} /></td>
                  <td className="num" style={{ fontWeight: 700 }}>{r.total.toFixed(2)}</td>
                  <td><button className="btn btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => set({ pocket: del(m.pocket, r.id) })}>✕</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => set({ pocket: [...m.pocket, { id: uid(), description: 'Pocket Fixing', numPockets: 0, qtyPerPocket: 1 }] })}>+ {t('addRow')}</button>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><b>{t('total')}: {pocketTotal.toFixed(2)} Nos</b><button className="btn btn-ghost btn-sm" onClick={() => addReport('Pocket Fixing', 'Nos', pocketTotal)}>{t('addToSiteReport')}</button></div>
          </div>
        </div>
      </>)}
      {tab === 'material' && (
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ margin: '0 0 8px', color: '#78350f' }}>{t('materialStock')}</h3>
          <p className="muted" style={{ marginBottom: 10 }}>{t('formula')}: {t('balanceQty')} = {t('availableQty')} - {t('consumedQty')}</p>
          <div className="table-wrap"><table>
            <thead><tr><th>{t('slNo')}</th><th>{t('material')}</th><th>{t('unit')}</th><th className="num">{t('availableQty')}</th><th className="num">{t('issuedQty')}</th><th className="num">{t('consumedQty')}</th><th className="num">{t('balanceQty')}</th><th></th></tr></thead>
            <tbody>
              {materialRows.map((r, i) => (
                <tr key={r.id}>
                  <td>{i+1}</td>
                  <td>
                    <input value={lang === 'kn' ? (r.nameKn || r.name) : r.name} onChange={e => {
                      const patch = lang === 'kn' ? { nameKn: e.target.value, name: r.name || e.target.value } : { name: e.target.value };
                      set({ materials: upd(m.materials, r.id, patch as any) });
                    }} />
                  </td>
                  <td><input value={r.unit} onChange={e => set({ materials: upd(m.materials, r.id, { unit: e.target.value }) })} style={{ width: 80 }} /></td>
                  <td className="num"><NumInput value={r.available} onValue={v => set({ materials: upd(m.materials, r.id, { available: v }) })} /></td>
                  <td className="num"><NumInput value={r.issued} onValue={v => set({ materials: upd(m.materials, r.id, { issued: v }) })} /></td>
                  <td className="num"><NumInput value={r.consumed} onValue={v => set({ materials: upd(m.materials, r.id, { consumed: v }) })} /></td>
                  <td className="num" style={{ fontWeight: 700, color: r.balance < 0 ? '#dc2626' : '#166534' }}>{r.balance.toFixed(2)}</td>
                  <td><button className="btn btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => set({ materials: del(m.materials, r.id) })}>✕</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <button className="btn btn-secondary btn-sm" style={{ marginTop: 10 }} onClick={() => set({ materials: [...m.materials, { id: uid(), name: 'Material', nameKn: 'ವಸ್ತು', unit: '', available: 0, issued: 0, consumed: 0 }] })}>+ {t('addRow')}</button>
        </div>
      )}

      {tab === 'report' && (
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ margin: '0 0 8px', color: '#78350f' }}>{t('siteReport')}</h3>
          <p className="muted" style={{ marginBottom: 10 }}>{t('formula')}: {t('amount')} = {t('quantity')} × {t('rate')}</p>
          <div className="table-wrap"><table>
            <thead><tr><th>{t('slNo')}</th><th>{t('description')}</th><th>{t('unit')}</th><th className="num">{t('quantity')}</th><th className="num">{t('rate')}</th><th className="num">{t('amount')}</th><th></th></tr></thead>
            <tbody>
              {reportRows.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', color: '#78716c', padding: 16 }}>{t('noData')}</td></tr>}
              {reportRows.map((r, i) => (
                <tr key={r.id}>
                  <td>{i+1}</td>
                  <td style={{ minWidth: 170 }}><DescSelect value={r.description} onChange={v => set({ reportItems: upd(m.reportItems, r.id, { description: v }) })} /></td>
                  <td style={{ minWidth: 120 }}><UnitSelect value={r.unit} onChange={v => set({ reportItems: upd(m.reportItems, r.id, { unit: v }) })} /></td>
                  <td className="num"><NumInput value={r.quantity} onValue={v => set({ reportItems: upd(m.reportItems, r.id, { quantity: v }) })} /></td>
                  <td className="num"><NumInput value={r.rate} onValue={v => set({ reportItems: upd(m.reportItems, r.id, { rate: v }) })} /></td>
                  <td className="num" style={{ fontWeight: 700 }}>{r.amount.toFixed(2)}</td>
                  <td><button className="btn btn-ghost btn-sm" style={{ color: '#dc2626' }} onClick={() => set({ reportItems: del(m.reportItems, r.id) })}>X</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => set({ reportItems: [...m.reportItems, { id: uid(), description: '', unit: 'Nos', quantity: 0, rate: 0 }] })}>+ {t('addRow')}</button>
            <div style={{ fontSize: 18 }}><span style={{ fontWeight: 700, color: '#78350f' }}>{t('reportTotal')}: </span><b>₹ {reportTotal.toFixed(2)}</b></div>
          </div>
          <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={onAddReportToBill}>➕ {t('addToBill')} ({t('siteReport')})</button>
          <p className="muted" style={{ marginTop: 6 }}>{t('addToBill')} → {t('createBill')}</p>
        </div>
      )}

      {msg && <div style={{ background: '#dcfce7', color: '#166534', padding: '10px 14px', borderRadius: 8, marginBottom: 12, fontWeight: 600 }}>{msg}</div>}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
        <button className="btn btn-primary" onClick={onSave}>{t('save')}</button>
        <button className="btn btn-secondary" onClick={onPreview}>{t('previewPdf')}</button>
        <button className="btn btn-secondary" onClick={onDownload}>{t('downloadPdf')}</button>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <h3 style={{ margin: '0 0 12px', color: '#78350f', fontSize: 16 }}>{t('savedMeasurements')}</h3>
        {saved.length === 0 && <div className="muted">{t('noData')}</div>}
        <div style={{ display: 'grid', gap: 8 }}>
          {saved.map(s => (
            <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '10px 0', borderBottom: '1px solid #f5f5f4', alignItems: 'center', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 700 }}>{s.projectName || t('siteMeasureShort')}</div>
                <div className="muted">{s.date} · {s.customerName || '-'}</div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="btn btn-secondary btn-sm" onClick={() => onLoad(s)}>{t('edit')}</button>
                <button className="btn btn-ghost btn-sm" onClick={() => onDeleteSaved(s.id)} style={{ color: '#dc2626' }}>{t('delete')}</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

