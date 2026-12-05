import type { ContractorProfile } from '../types';

export const DEFAULT_PROFILE: ContractorProfile = {
  contractorName: 'BASAVARAJ',
  businessName: 'BASAVARAJ CONTRACTOR',
  gstin: '29AVZPB5093Q2ZD',
  mobile: '+91 9483381516',
  address: '#196/71, Ward No.2, Adoni Road, Near Virabhadreshwara Temple, Karekal Village, Ballari Tq & Dist. - 583 111.',
};

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const todayISO = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const fmtDate = (iso: string) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
};
