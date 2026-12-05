import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n/context';
import type { SteelCalc, SteelEntry, ContractorProfile } from '../types';
import { ROD_DIAMETERS, LENGTH_UNITS } from '../types';
import { uid, todayISO } from '../lib/defaults';
import { toMetres, unitWeightPerMetre, calcSteelEntry, computeShapeCuttingLengthM, round2, round3 } from '../lib/calc';
import { getAllSteel, saveSteel, deleteSteel, getProfile } from '../lib/db';
import { pdf } from '@react-pdf/renderer';
import { SteelPdfDoc } from '../components/SteelPdf';

const emptyEntry = (): SteelEntry => ({
  id: uid(), barMark: '', diameter: 8, numRods: 1, lengthValue: 0, lengthUnit: 'ft',
  cuttingLengthM: 0, shape: 'straight',
  straightLength: 0, bendLength: 0, hookLength: 0, lapLength: 0, numBends: 0, additionalLength: 0, shapeUnit: 'ft',
  manualWeight: undefined,
});

function newCalc(): SteelCalc {
  return { id: uid(), projectName: '', workDescription: '', customerName: '', date: todayISO(), ratePerKg: 0, entries: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
}

function ShapeDiagram({ shape }: { shape: SteelEntry['shape'] }) {
  const common = { stroke: '#78350f', strokeWidth: 4, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 120 60" width="120" height="60" style={{ background: '#fef3c7', borderRadius: 8, border: '1px solid #fcd34d' }}>
      {shape === 'straight' && <line x1="10" y1="30" x2="110" y2="30" {...common} />}
      {shape === 'L' && <polyline points="20,10 20,50 100,50" {...common} />}
      {shape === 'U' && <polyline points="20,10 20,50 100,50 100,10" {...common} />}
      {shape === 'crank' && <polyline points="10,45 35,45 55,15 85,15 105,45" {...common} />}
      {shape === 'stirrup' && <rect x="25" y="10" width="70" height="40" rx="4" {...common} />}
      {shape === 'custom' && <><polyline points="10,45 30,15 60,40 90,10 110,30" {...common} /><text x="60" y="55" fontSize="8" textAnchor="middle" fill="#78350f">custom</text></>}
    </svg>
  );
}

export default function SteelCalcPage() {
  const { t, lang } = useI18n();
  const nav = useNavigate();
  const [calc, setCalc] = useState<SteelCalc>(newCalc());
  const [draft, setDraft] = useState<SteelEntry>(emptyEntry());
  const [profile, setProfile] = useState<ContractorProfile | null>(null);
  const [saved, setSaved] = useState<SteelCalc[]>([]);
  const [msg, setMsg] = useState('');

  const loadSaved = async () => setSaved(await getAllSteel());
  useEffect(() => { getProfile().then(setProfile); loadSaved(); }, []);

  const draftDia = draft.diameter === 0 ? (draft.customDiameter || 0) : draft.diameter;
  const draftCutting = draft.shape === 'straight'
    ? round3(toMetres(draft.lengthValue || 0, draft.lengthUnit))
    : computeShapeCuttingLengthM(draft);
  const draftTotalLen = round3((draft.numRods || 0) * draftCutting);
  const draftUnitW = unitWeightPerMetre(draftDia);
  const draftTheo = round2(draftTotalLen * draftUnitW);
  const draftWeight = (draft.manualWeight && draft.manualWeight > 0) ? round2(draft.manualWeight) : draftTheo;

  const setD = (patch: Partial<SteelEntry>) => setDraft(d => ({ ...d, ...patch }));

  const applyShapeCalc = () => {
    const m = computeShapeCuttingLengthM(draft);
    setD({ cuttingLengthM: m });
  };

  const addEntry = () => {
    if (!draftDia || !draft.numRods) { alert('Enter diameter and number of rods'); return; }
    const cutting = draft.shape === 'straight' ? round3(toMetres(draft.lengthValue || 0, draft.lengthUnit)) : (draft.cuttingLengthM || computeShapeCuttingLengthM(draft));
    if (cutting <= 0) { alert('Enter length'); return; }
    const entry: SteelEntry = { ...draft, id: uid(), cuttingLengthM: cutting, manualWeight: draft.manualWeight && draft.manualWeight > 0 ? draft.manualWeight : undefined };
    setCalc(c => ({ ...c, entries: [...c.entries, entry] }));
    setDraft(emptyEntry());
  };

  const removeEntry = (id: string) => setCalc(c => ({ ...c, entries: c.entries.filter(e => e.id !== id) }));

  const totals = useMemo(() => {
    let len = 0, wt = 0;
    for (const e of calc.entries) { const c = calcSteelEntry(e); len += c.totalLengthM; wt += c.weight; }
    len = round2(len); wt = round2(wt);
    const cost = round2(wt * (calc.ratePerKg || 0));
    return { len, wt, cost };
  }, [calc]);

  const onSave = async () => {
    const c = { ...calc, updatedAt: new Date().toISOString() };
    await saveSteel(c);
    setCalc(c);
    setMsg(t('calcSaved'));
    loadSaved();
    setTimeout(() => setMsg(''), 2000);
  };

  const onLoad = (c: SteelCalc) => { setCalc(c); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const onDeleteSaved = async (id: string) => { if (!confirm(t('confirmDelete'))) return; await deleteSteel(id); loadSaved(); };

  const onNew = () => setCalc(newCalc());

  const onAddToBill = () => {
    if (totals.wt <= 0) { alert('No steel weight to add'); return; }
    const payload = {
      description: 'Reinforcement Steel',
      unit: 'Kg',
      quantity: totals.wt,
      rate: round2(calc.ratePerKg || 0),
      projectName: calc.projectName,
      customerName: calc.customerName,
    };
    localStorage.setItem('steel_to_bill', JSON.stringify(payload));
    nav('/bill/new');
  };

  const makePdf = async () => {
    if (!profile) return null;
    return await pdf(<SteelPdfDoc calc={calc} profile={profile} />).toBlob();
  };
  const onDownload = async () => {
    const blob = await makePdf(); if (!blob) return;
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = `Steel-${calc.projectName || 'report'}.pdf`; a.click(); URL.revokeObjectURL(url);
  };
  const onPreview = async () => {
    const blob = await makePdf(); if (!blob) return;
    window.open(URL.createObjectURL(blob), '_blank');
  };

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <h2 className="section-title" style={{ margin: 0 }}>🔩 {t('steelCalc')}</h2>
        <button className="btn btn-ghost btn-sm" onClick={onNew}>{t('newCalc')}</button>
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div className="grid2">
          <div className="field"><label>{t('projectName')}</label><input value={calc.projectName} onChange={e => setCalc({ ...calc, projectName: e.target.value })} /></div>
          <div className="field"><label>{t('customerName')}</label><input value={calc.customerName} onChange={e => setCalc({ ...calc, customerName: e.target.value })} /></div>
          <div className="field"><label>{t('nameOfWork')} / {t('description')}</label><input value={calc.workDescription} onChange={e => setCalc({ ...calc, workDescription: e.target.value })} /></div>
          <div className="field"><label>{t('measurementDate')}</label><input type="date" value={calc.date} onChange={e => setCalc({ ...calc, date: e.target.value })} /></div>
          <div className="field"><label>{t('steelRate')}</label><input type="number" min="0" step="any" value={calc.ratePerKg || ''} onChange={e => setCalc({ ...calc, ratePerKg: parseFloat(e.target.value) || 0 })} /></div>
        </div>
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <h3 style={{ margin: '0 0 12px', color: '#78350f', fontSize: 16 }}>{t('addToTable')}</h3>
        <div className="grid2">
          <div className="field"><label>{t('barMark')}</label><input value={draft.barMark} onChange={e => setD({ barMark: e.target.value })} placeholder="e.g. B1" /></div>
          <div className="field">
            <label>{t('diameter')}</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <select value={draft.diameter} onChange={e => setD({ diameter: parseFloat(e.target.value) })} style={{ flex: 1 }}>
                {ROD_DIAMETERS.map(d => <option key={d} value={d}>{d} mm</option>)}
                <option value={0}>{t('custom')}</option>
              </select>
              {draft.diameter === 0 && <input type="number" min="0" step="any" placeholder="mm" value={draft.customDiameter || ''} onChange={e => setD({ customDiameter: parseFloat(e.target.value) || 0 })} style={{ width: 100 }} />}
            </div>
          </div>
          <div className="field"><label>{t('numRods')}</label><input type="number" min="1" step="1" value={draft.numRods || ''} onChange={e => setD({ numRods: parseInt(e.target.value) || 0 })} /></div>
          <div className="field">
            <label>{t('rodShape')}</label>
            <select value={draft.shape} onChange={e => setD({ shape: e.target.value as any })}>
              <option value="straight">{t('straight')}</option>
              <option value="L">{t('lBend')}</option>
              <option value="U">{t('uBend')}</option>
              <option value="crank">{t('crank')}</option>
              <option value="stirrup">{t('stirrup')}</option>
              <option value="custom">{t('custom')}</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', margin: '8px 0 12px', flexWrap: 'wrap' }}>
          <ShapeDiagram shape={draft.shape} />
          <div className="muted" style={{ flex: 1, minWidth: 200 }}>{t('manualEntryNote')}</div>
        </div>

        {draft.shape === 'straight' ? (
          <div className="grid2">
            <div className="field">
              <label>{t('lengthEach')}</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input type="number" min="0" step="any" value={draft.lengthValue || ''} onChange={e => setD({ lengthValue: parseFloat(e.target.value) || 0 })} style={{ flex: 1 }} />
                <select value={draft.lengthUnit} onChange={e => setD({ lengthUnit: e.target.value as any })} style={{ width: 130 }}>
                  {LENGTH_UNITS.map(u => <option key={u.value} value={u.value}>{lang === 'kn' ? u.labelKn : u.labelEn}</option>)}
                </select>
              </div>
            </div>
            <div className="field">
              <label>{t('cuttingLength')} ({t('auto')})</label>
              <input readOnly value={draftCutting ? draftCutting.toFixed(3) + ' m' : ''} style={{ background: '#f5f5f4' }} />
            </div>
          </div>
        ) : (
          <>
            <div className="grid2">
              <div className="field"><label>{t('straightLen')}</label><input type="number" min="0" step="any" value={draft.straightLength || ''} onChange={e => setD({ straightLength: parseFloat(e.target.value) || 0 })} /></div>
              <div className="field"><label>{t('bendLen')} (per bend)</label><input type="number" min="0" step="any" value={draft.bendLength || ''} onChange={e => setD({ bendLength: parseFloat(e.target.value) || 0 })} /></div>
              <div className="field"><label>{t('hookLen')}</label><input type="number" min="0" step="any" value={draft.hookLength || ''} onChange={e => setD({ hookLength: parseFloat(e.target.value) || 0 })} /></div>
              <div className="field"><label>{t('lapLen')}</label><input type="number" min="0" step="any" value={draft.lapLength || ''} onChange={e => setD({ lapLength: parseFloat(e.target.value) || 0 })} /></div>
              <div className="field"><label>{t('numBends')}</label><input type="number" min="0" step="1" value={draft.numBends || ''} onChange={e => setD({ numBends: parseInt(e.target.value) || 0 })} /></div>
              <div className="field"><label>{t('addLen')}</label><input type="number" min="0" step="any" value={draft.additionalLength || ''} onChange={e => setD({ additionalLength: parseFloat(e.target.value) || 0 })} /></div>
              <div className="field">
                <label>{t('unit')}</label>
                <select value={draft.shapeUnit} onChange={e => setD({ shapeUnit: e.target.value as any })}>
                  {LENGTH_UNITS.map(u => <option key={u.value} value={u.value}>{lang === 'kn' ? u.labelKn : u.labelEn}</option>)}
                </select>
              </div>
              <div className="field">
                <label>{t('finalCutLen')}</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input type="number" min="0" step="any" value={draft.cuttingLengthM || ''} onChange={e => setD({ cuttingLengthM: parseFloat(e.target.value) || 0 })} style={{ flex: 1 }} />
                  <button className="btn btn-ghost btn-sm" onClick={applyShapeCalc} type="button">{t('compute')}</button>
                </div>
                <div className="muted" style={{ marginTop: 4 }}>{t('auto')}: {draftCutting.toFixed(3)} m</div>
              </div>
            </div>
          </>
        )}

        <div className="grid2" style={{ marginTop: 4 }}>
          <div className="field"><label>{t('actualWeight')}</label><input type="number" min="0" step="any" value={draft.manualWeight ?? ''} onChange={e => setD({ manualWeight: e.target.value === '' ? undefined : parseFloat(e.target.value) })} placeholder={t('theoretical') + ': ' + draftTheo.toFixed(2)} /></div>
        </div>

        <div style={{ background: '#fef3c7', borderRadius: 10, padding: 12, marginTop: 4, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
          <div><div className="muted">{t('diameter')}</div><b>{draftDia} mm</b></div>
          <div><div className="muted">{t('unitWeight')}</div><b>{draftUnitW.toFixed(3)} kg/m</b></div>
          <div><div className="muted">{t('totalLength')}</div><b>{draftTotalLen.toFixed(3)} m</b></div>
          <div><div className="muted">{t('theoretical')}</div><b>{draftTheo.toFixed(2)} kg</b></div>
          <div><div className="muted">{t('totalWeight')}</div><b style={{ color: '#78350f' }}>{draftWeight.toFixed(2)} kg</b></div>
        </div>

        <button className="btn btn-primary" onClick={addEntry} style={{ marginTop: 14 }}>+ {t('addToTable')}</button>
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <h3 style={{ margin: '0 0 12px', color: '#78350f', fontSize: 16 }}>{t('steelTable')}</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t('slNo')}</th>
                <th>{t('barMark')}</th>
                <th>{t('diameter')}</th>
                <th className="num">{t('nos')}</th>
                <th className="num">{t('cuttingLength')} (m)</th>
                <th className="num">{t('totalLength')}</th>
                <th className="num">{t('unitWeight')}</th>
                <th className="num">{t('weightKg')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {calc.entries.length === 0 && <tr><td colSpan={9} style={{ textAlign: 'center', color: '#78716c', padding: 16 }}>-</td></tr>}
              {calc.entries.map((e, i) => {
                const c = calcSteelEntry(e);
                return (
                  <tr key={e.id}>
                    <td>{i + 1}</td>
                    <td>{e.barMark || '-'}</td>
                    <td>{c.dia}</td>
                    <td className="num">{e.numRods}</td>
                    <td className="num">{e.cuttingLengthM.toFixed(3)}</td>
                    <td className="num">{c.totalLengthM.toFixed(3)}</td>
                    <td className="num">{c.unitWeight.toFixed(3)}</td>
                    <td className="num" style={{ fontWeight: 600 }}>{c.weight.toFixed(2)}{e.manualWeight ? ' *' : ''}</td>
                    <td><button className="btn btn-ghost btn-sm" onClick={() => removeEntry(e.id)} style={{ color: '#dc2626', padding: '6px 10px' }}>✕</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {calc.entries.some(e => e.manualWeight) && <div className="muted" style={{ marginTop: 6 }}>* manual weight</div>}

        <div style={{ maxWidth: 360, marginLeft: 'auto', marginTop: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}><span>{t('totalSteelLength')}</span><b>{totals.len.toFixed(3)} m</b></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}><span>{t('totalSteelWeight')}</span><b>{totals.wt.toFixed(2)} kg</b></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}><span>{t('steelRate')}</span><span>₹ {Number(calc.ratePerKg||0).toFixed(2)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderTop: '2px solid #78350f', marginTop: 6, fontSize: 18 }}>
            <span style={{ fontWeight: 800, color: '#78350f' }}>{t('steelCost')}</span>
            <b style={{ color: '#78350f' }}>₹ {totals.cost.toFixed(2)}</b>
          </div>
        </div>
      </div>

      {msg && <div style={{ background: '#dcfce7', color: '#166534', padding: '10px 14px', borderRadius: 8, marginBottom: 12, fontWeight: 600 }}>{msg}</div>}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
        <button className="btn btn-primary" onClick={onSave}>{t('save')}</button>
        <button className="btn btn-secondary" onClick={onPreview}>{t('previewPdf')}</button>
        <button className="btn btn-secondary" onClick={onDownload}>{t('downloadPdf')}</button>
        <button className="btn btn-ghost" onClick={onAddToBill} style={{ borderColor: '#92400e', color: '#92400e' }}>➕ {t('addToBill')}</button>
      </div>

      <div className="card" style={{ padding: 16 }}>
        <h3 style={{ margin: '0 0 12px', color: '#78350f', fontSize: 16 }}>{t('savedCalcs')}</h3>
        {saved.length === 0 && <div className="muted">{t('noBills')}</div>}
        <div style={{ display: 'grid', gap: 8 }}>
          {saved.map(s => {
            let wt = 0; for (const e of s.entries) wt += calcSteelEntry(e).weight;
            return (
              <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '10px 0', borderBottom: '1px solid #f5f5f4', alignItems: 'center', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{s.projectName || t('steelCalc')}</div>
                  <div className="muted">{s.date} · {s.entries.length} rows · {round2(wt).toFixed(2)} kg</div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => onLoad(s)}>{t('edit')}</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => onDeleteSaved(s.id)} style={{ color: '#dc2626' }}>{t('delete')}</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
