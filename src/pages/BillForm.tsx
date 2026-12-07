import { useEffect, useMemo, useState } from 'react';
import { NumInput } from '../components/NumInput';
import { useNavigate, useParams } from 'react-router-dom';
import { useI18n } from '../i18n/context';
import type { Bill, WorkItem, ContractorProfile } from '../types';
import { UNITS, COMMON_WORK_ITEMS } from '../types';
import { uid, todayISO } from '../lib/defaults';
import { calcAmount, round2, numberToWordsIndian } from '../lib/calc';
import { getBill, saveBill, nextBillNumber, getProfile } from '../lib/db';
import { pdf } from '@react-pdf/renderer';
import { BillPdfDoc } from '../components/BillPdf';

const emptyItem = (): WorkItem => ({ id: uid(), description: '', unit: 'Nos', quantity: 0, rate: 0 });

function newBill(billNumber: string): Bill {
  const t = todayISO();
  return {
    id: uid(), billNumber, referenceNumber: '', billDate: t,
    customerName: '', customerAddress: '', customerGstin: '',
    workOrderNumber: '', dateOfCompletion: '', nameOfWork: '',
    scheduleStart: '', scheduleEnd: '',
    items: [emptyItem()],
    cgstRate: 9, sgstRate: 9, igstRate: 18,
    applyGst: false, gstType: 'intra',
    roundOff: 0, notes: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  };
}

export default function BillForm() {
  const { t } = useI18n();
  const nav = useNavigate();
  const { id } = useParams();
  const [bill, setBill] = useState<Bill | null>(null);
  const [profile, setProfile] = useState<ContractorProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    (async () => {
      const p = await getProfile();
      setProfile(p);
      if (id) {
        const b = await getBill(id);
        setBill(b ? { ...b, items: b.items.length ? b.items : [emptyItem()] } : newBill(await nextBillNumber()));
      } else {
        const n = await nextBillNumber();
        const b = newBill(n);
        // pull steel handoff if any
        const handoff = localStorage.getItem('steel_to_bill');
        if (handoff) {
          try {
            const h = JSON.parse(handoff);
            b.items = [ { id: uid(), description: h.description || 'Reinforcement Steel', unit: h.unit || 'Kg', quantity: round2(h.quantity || 0), rate: round2(h.rate || 0) } ];
            if (h.projectName && !b.nameOfWork) b.nameOfWork = h.projectName;
            if (h.customerName && !b.customerName) b.customerName = h.customerName;
          } catch {}
          localStorage.removeItem('steel_to_bill');
        }
        // pull site report handoff
        const sh = localStorage.getItem('site_to_bill');
        if (sh) {
          try {
            const payload = JSON.parse(sh);
            if (Array.isArray(payload.items) && payload.items.length) {
              const mapped = payload.items.map((it: any) => ({ id: uid(), description: it.description || '', unit: it.unit || 'Nos', quantity: round2(Number(it.quantity) || 0), rate: round2(Number(it.rate) || 0) }));
              // if we already got a steel item, append; otherwise replace the empty row
              const hasOnlyEmpty = b.items.length === 1 && !b.items[0].description && !b.items[0].quantity && !b.items[0].rate;
              b.items = hasOnlyEmpty ? mapped : [...b.items, ...mapped];
            }
            if (payload.projectName && !b.nameOfWork) b.nameOfWork = payload.projectName;
            if (payload.customerName && !b.customerName) b.customerName = payload.customerName;
          } catch {}
          localStorage.removeItem('site_to_bill');
        }
        setBill(b);
      }
    })();
  }, [id]);

  const totals = useMemo(() => {
    if (!bill) return { sub: 0, cgst: 0, sgst: 0, igst: 0, tax: 0, grand: 0, rounded: 0 };
    const sub = round2(bill.items.reduce((s, it) => s + calcAmount(it.quantity, it.rate), 0));
    let cgst = 0, sgst = 0, igst = 0;
    if (bill.applyGst) {
      if (bill.gstType === 'intra') {
        cgst = round2(sub * (Number(bill.cgstRate) || 0) / 100);
        sgst = round2(sub * (Number(bill.sgstRate) || 0) / 100);
      } else {
        igst = round2(sub * (Number(bill.igstRate) || 0) / 100);
      }
    }
    const tax = round2(cgst + sgst + igst);
    const grand = round2(sub + tax);
    const rounded = round2(grand + (Number(bill.roundOff) || 0));
    return { sub, cgst, sgst, igst, tax, grand, rounded };
  }, [bill]);

  if (!bill || !profile) return <div className="page">...</div>;

  const set = (patch: Partial<Bill>) => setBill(b => b ? { ...b, ...patch } : b);
  const setItem = (idx: number, patch: Partial<WorkItem>) => {
    const items = bill.items.map((it, i) => i === idx ? { ...it, ...patch } : it);
    set({ items });
  };
  const addItem = () => set({ items: [...bill.items, emptyItem()] });
  const delItem = (idx: number) => {
    if (!confirm(t('confirmDelete'))) return;
    const items = bill.items.filter((_, i) => i !== idx);
    set({ items: items.length ? items : [emptyItem()] });
  };

  const onSave = async (): Promise<Bill | null> => {
    if (saving) return bill;
    if (!bill.customerName.trim() && !bill.nameOfWork.trim() && bill.items.every(it => !it.description.trim() && !it.quantity && !it.rate)) {
      setMsg('Please enter bill details before saving.'); setTimeout(() => setMsg(''), 2500); return null;
    }
    setSaving(true);
    try {
      const b = { ...bill, updatedAt: new Date().toISOString() };
      await saveBill(b);
      setBill(b);
      setMsg(t('billSaved'));
      setTimeout(() => setMsg(''), 2000);
      if (!id) nav(`/bill/${b.id}`, { replace: true });
      return b;
    } catch {
      setMsg('Could not save bill. Please try again.'); setTimeout(() => setMsg(''), 2500); return null;
    } finally { setSaving(false); }
  };

  const makePdf = async (b: Bill) => {
    const blob = await pdf(<BillPdfDoc bill={b} profile={profile} totals={totals} />).toBlob();
    return blob;
  };

  const onDownload = async () => {
    const b = await onSave(); if (!b) return;
    const blob = await makePdf(b);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `Bill-${b.billNumber || 'draft'}.pdf`; a.click();
    URL.revokeObjectURL(url);
  };
  const onPreview = async () => {
    const b = await onSave(); if (!b) return;
    const blob = await makePdf(b);
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };
  const onShare = async () => {
    const b = await onSave(); if (!b) return;
    const blob = await makePdf(b);
    const file = new File([blob], `Bill-${b.billNumber || 'draft'}.pdf`, { type: 'application/pdf' });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ title: `Bill ${b.billNumber}`, files: [file] });
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = file.name; a.click();
      window.open(`https://wa.me/?text=${encodeURIComponent(`Bill ${b.billNumber} - ${profile.businessName}`)}`, '_blank');
    }
  };

  return (
    <div className="page">
      <h2 className="section-title">📄 {t('createBill')}</h2>

      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <h3 style={{ margin: '0 0 12px', color: '#78350f', fontSize: 16 }}>{t('billInfo')}</h3>
        <div className="grid2">
          <div className="field"><label>{t('referenceNo')}</label><input value={bill.referenceNumber} onChange={e => set({ referenceNumber: e.target.value })} /></div>
          <div className="field"><label>{t('billNo')}</label><input value={bill.billNumber} onChange={e => set({ billNumber: e.target.value })} /></div>
          <div className="field"><label>{t('billDate')}</label><input type="date" value={bill.billDate} onChange={e => set({ billDate: e.target.value })} /></div>
          <div className="field"><label>{t('workOrderNo')}</label><input value={bill.workOrderNumber} onChange={e => set({ workOrderNumber: e.target.value })} /></div>
          <div className="field"><label>{t('customerName')}</label><input value={bill.customerName} onChange={e => set({ customerName: e.target.value })} /></div>
          <div className="field"><label>{t('customerGstin')}</label><input value={bill.customerGstin} onChange={e => set({ customerGstin: e.target.value })} /></div>
          <div className="field" style={{ gridColumn: '1 / -1' }}><label>{t('customerAddress')}</label><textarea rows={2} value={bill.customerAddress} onChange={e => set({ customerAddress: e.target.value })} /></div>
          <div className="field" style={{ gridColumn: '1 / -1' }}><label>{t('nameOfWork')}</label><input value={bill.nameOfWork} onChange={e => set({ nameOfWork: e.target.value })} /></div>
          <div className="field"><label>{t('dateOfCompletion')}</label><input type="date" value={bill.dateOfCompletion} onChange={e => set({ dateOfCompletion: e.target.value })} /></div>
          <div></div>
          <div className="field"><label>{t('scheduleStart')}</label><input type="date" value={bill.scheduleStart} onChange={e => set({ scheduleStart: e.target.value })} /></div>
          <div className="field"><label>{t('scheduleEnd')}</label><input type="date" value={bill.scheduleEnd} onChange={e => set({ scheduleEnd: e.target.value })} /></div>
        </div>
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <h3 style={{ margin: '0 0 12px', color: '#78350f', fontSize: 16 }}>{t('workTable')}</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: 40 }}>{t('slNo')}</th>
                <th style={{ minWidth: 180 }}>{t('description')}</th>
                <th style={{ width: 90 }}>{t('unit')}</th>
                <th style={{ width: 90 }} className="num">{t('quantity')}</th>
                <th style={{ width: 100 }} className="num">{t('rate')}</th>
                <th style={{ width: 110 }} className="num">{t('amount')}</th>
                <th style={{ width: 50 }}></th>
              </tr>
            </thead>
            <tbody>
              {bill.items.map((it, idx) => (
                <tr key={it.id}>
                  <td>{idx + 1}</td>
                  <td>
                    <input list="work-items" value={it.description} onChange={e => setItem(idx, { description: e.target.value })} placeholder={t('description')} />
                  </td>
                  <td>
                    <select value={it.unit} onChange={e => setItem(idx, { unit: e.target.value })}>
                      {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </td>
                  <td><NumInput className="num" value={it.quantity} onValue={v => setItem(idx, { quantity: v })} /></td>
                  <td><NumInput className="num" value={it.rate} onValue={v => setItem(idx, { rate: v })} /></td>
                  <td className="num" style={{ fontWeight: 600 }}>{calcAmount(it.quantity, it.rate).toFixed(2)}</td>
                  <td><button className="btn btn-ghost btn-sm" onClick={() => delItem(idx)} style={{ padding: '6px 10px', color: '#dc2626' }}>✕</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <datalist id="work-items">
          {COMMON_WORK_ITEMS.map(w => <option key={w} value={w} />)}
        </datalist>
        <button className="btn btn-secondary btn-sm" onClick={addItem} style={{ marginTop: 12 }}>+ {t('addRow')}</button>
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <h3 style={{ margin: '0 0 12px', color: '#78350f', fontSize: 16 }}>GST / {t('total')}</h3>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, fontSize: 15 }}>
          <input type="checkbox" checked={bill.applyGst} onChange={e => set({ applyGst: e.target.checked })} style={{ width: 22, height: 22 }} />
          {t('applyGst')}
        </label>
        {bill.applyGst && (
          <div style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', gap: 16, marginBottom: 10, flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><input type="radio" name="gstType" checked={bill.gstType === 'intra'} onChange={() => set({ gstType: 'intra' })} /> {t('intra')}</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}><input type="radio" name="gstType" checked={bill.gstType === 'inter'} onChange={() => set({ gstType: 'inter' })} /> {t('inter')}</label>
            </div>
            <div className="grid2">
              {bill.gstType === 'intra' ? (<>
                <div className="field"><label>{t('cgst')} %</label><NumInput value={bill.cgstRate} onValue={v => set({ cgstRate: v })} /></div>
                <div className="field"><label>{t('sgst')} %</label><NumInput value={bill.sgstRate} onValue={v => set({ sgstRate: v })} /></div>
              </>) : (
                <div className="field"><label>{t('igst')} %</label><NumInput value={bill.igstRate} onValue={v => set({ igstRate: v })} /></div>
              )}
            </div>
          </div>
        )}
        <div style={{ maxWidth: 360, marginLeft: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}><span>{t('total')}</span><b>₹ {totals.sub.toFixed(2)}</b></div>
          {bill.applyGst && bill.gstType === 'intra' && <>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}><span>{t('cgst')} ({bill.cgstRate}%)</span><span>₹ {totals.cgst.toFixed(2)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}><span>{t('sgst')} ({bill.sgstRate}%)</span><span>₹ {totals.sgst.toFixed(2)}</span></div>
          </>}
          {bill.applyGst && bill.gstType === 'inter' && (
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}><span>{t('igst')} ({bill.igstRate}%)</span><span>₹ {totals.igst.toFixed(2)}</span></div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', alignItems: 'center', gap: 8 }}>
            <span>{t('roundOff')}</span>
            <NumInput value={bill.roundOff} onValue={v => set({ roundOff: v })} allowNegative style={{ width: 120, textAlign: 'right' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderTop: '2px solid #78350f', marginTop: 6, fontSize: 18 }}>
            <span style={{ fontWeight: 800, color: '#78350f' }}>{t('totalAmount')}</span>
            <b style={{ color: '#78350f' }}>₹ {totals.rounded.toFixed(2)}</b>
          </div>
          <div style={{ fontSize: 13, color: '#57534e', marginTop: 4 }}><b>{t('amountWords')}:</b> {numberToWordsIndian(totals.rounded)}</div>
        </div>
      </div>

      {msg && <div style={{ background: '#dcfce7', color: '#166534', padding: '10px 14px', borderRadius: 8, marginBottom: 12, fontWeight: 600 }}>{msg}</div>}

      <div className="sticky-actions no-print">
        <button className="btn btn-primary" onClick={onSave} disabled={saving}>{t('save')}</button>
        <button className="btn btn-secondary" onClick={onPreview}>{t('previewPdf')}</button>
        <button className="btn btn-secondary" onClick={onDownload}>{t('downloadPdf')}</button>
        <button className="btn btn-ghost" onClick={onShare}>{t('share')}</button>
      </div>
    </div>
  );
}

