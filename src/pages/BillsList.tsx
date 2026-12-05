import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/context';
import type { Bill } from '../types';
import { getAllBills, deleteBill } from '../lib/db';
import { fmtDate } from '../lib/defaults';
import { calcAmount, round2 } from '../lib/calc';

export default function BillsList() {
  const { t } = useI18n();
  const [bills, setBills] = useState<Bill[]>([]);
  const [qNo, setQNo] = useState('');
  const [qName, setQName] = useState('');

  const load = async () => setBills(await getAllBills());
  useEffect(() => { load(); }, []);

  const filtered = bills.filter(b => {
    const noOk = !qNo || (b.billNumber || '').toLowerCase().includes(qNo.toLowerCase());
    const nameOk = !qName || (b.customerName || '').toLowerCase().includes(qName.toLowerCase());
    return noOk && nameOk;
  });

  const onDelete = async (id: string) => {
    if (!confirm(t('confirmDelete'))) return;
    await deleteBill(id);
    load();
  };

  const totalOf = (b: Bill) => {
    const sub = round2(b.items.reduce((s, it) => s + calcAmount(it.quantity, it.rate), 0));
    let tax = 0;
    if (b.applyGst) {
      if (b.gstType === 'intra') tax = round2(sub * ((Number(b.cgstRate)||0) + (Number(b.sgstRate)||0)) / 100);
      else tax = round2(sub * (Number(b.igstRate)||0) / 100);
    }
    return round2(sub + tax + (Number(b.roundOff)||0));
  };

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <h2 className="section-title" style={{ margin: 0 }}>📚 {t('history')}</h2>
        <Link to="/bill/new" className="btn btn-primary btn-sm" style={{ textDecoration: 'none' }}>+ {t('createBill')}</Link>
      </div>
      <div className="card" style={{ padding: 12, marginBottom: 16 }}>
        <div className="grid2">
          <div className="field" style={{ margin: 0 }}><label>{t('searchBillNo')}</label><input value={qNo} onChange={e => setQNo(e.target.value)} placeholder={t('billNo')} /></div>
          <div className="field" style={{ margin: 0 }}><label>{t('searchCustomer')}</label><input value={qName} onChange={e => setQName(e.target.value)} placeholder={t('customerName')} /></div>
        </div>
      </div>

      {filtered.length === 0 && <div className="card" style={{ padding: 24, textAlign: 'center', color: '#78716c' }}>{t('noBills')}</div>}

      <div style={{ display: 'grid', gap: 10 }}>
        {filtered.map(b => (
          <div key={b.id} className="card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, color: '#78350f', fontSize: 16 }}>Bill #{b.billNumber || '-'}</div>
                <div style={{ fontSize: 14, marginTop: 2 }}>{b.customerName || '-'}</div>
                <div className="muted" style={{ marginTop: 4 }}>{fmtDate(b.billDate)} · {b.nameOfWork || ''}</div>
                <div style={{ marginTop: 6, fontWeight: 700 }}>₹ {totalOf(b).toFixed(2)}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <Link to={`/bill/${b.id}`} className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>{t('edit')}</Link>
                <button className="btn btn-ghost btn-sm" onClick={() => onDelete(b.id)} style={{ color: '#dc2626' }}>{t('delete')}</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
