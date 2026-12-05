import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Bill, SteelCalc, SiteMeasurement, ContractorProfile } from '../types';
import { DEFAULT_PROFILE } from './defaults';

interface BCDB extends DBSchema {
  bills: { key: string; value: Bill; indexes: { 'by-date': string; 'by-billNo': string; 'by-customer': string } };
  steel: { key: string; value: SteelCalc; indexes: { 'by-date': string } };
  site: { key: string; value: SiteMeasurement; indexes: { 'by-date': string } };
  settings: { key: string; value: any };
}

let dbp: Promise<IDBPDatabase<BCDB>> | null = null;
function db() {
  if (!dbp) {
    dbp = openDB<BCDB>('basavaraj-contractor', 2, {
      upgrade(d, oldVersion) {
        if (oldVersion < 1) {
          const bills = d.createObjectStore('bills', { keyPath: 'id' });
          bills.createIndex('by-date', 'updatedAt');
          bills.createIndex('by-billNo', 'billNumber');
          bills.createIndex('by-customer', 'customerName');
          const steel = d.createObjectStore('steel', { keyPath: 'id' });
          steel.createIndex('by-date', 'updatedAt');
          d.createObjectStore('settings');
        }
        if (oldVersion < 2) {
          if (!d.objectStoreNames.contains('site')) {
            const site = d.createObjectStore('site', { keyPath: 'id' });
            site.createIndex('by-date', 'updatedAt');
          }
        }
      },
    });
  }
  return dbp;
}

export async function getProfile(): Promise<ContractorProfile> {
  const p = await (await db()).get('settings', 'profile');
  return { ...DEFAULT_PROFILE, ...(p || {}) };
}
export async function saveProfile(p: ContractorProfile) {
  await (await db()).put('settings', p, 'profile');
}

export async function getAllBills(): Promise<Bill[]> {
  const all = await (await db()).getAll('bills');
  return all.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}
export async function getBill(id: string) { return (await db()).get('bills', id); }
export async function saveBill(b: Bill) { await (await db()).put('bills', b); }
export async function deleteBill(id: string) { await (await db()).delete('bills', id); }

export async function nextBillNumber(): Promise<string> {
  const bills = await getAllBills();
  let max = 0;
  for (const b of bills) {
    const m = String(b.billNumber || '').match(/(\d+)/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return String(max + 1).padStart(3, '0');
}

export async function getAllSteel(): Promise<SteelCalc[]> {
  const all = await (await db()).getAll('steel');
  return all.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}
export async function getSteel(id: string) { return (await db()).get('steel', id); }
export async function saveSteel(s: SteelCalc) { await (await db()).put('steel', s); }
export async function deleteSteel(id: string) { await (await db()).delete('steel', id); }

export async function getAllSite(): Promise<SiteMeasurement[]> {
  const all = await (await db()).getAll('site');
  return all.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}
export async function getSite(id: string) { return (await db()).get('site', id); }
export async function saveSite(s: SiteMeasurement) { await (await db()).put('site', s); }
export async function deleteSite(id: string) { await (await db()).delete('site', id); }

export async function exportBackup() {
  const d = await db();
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    profile: await getProfile(),
    bills: await d.getAll('bills'),
    steel: await d.getAll('steel'),
    site: await d.getAll('site'),
  };
}
export async function importBackup(data: any) {
  const d = await db();
  if (data.profile) await saveProfile(data.profile);
  if (Array.isArray(data.bills)) {
    for (const b of data.bills) if (b && b.id) await d.put('bills', b);
  }
  if (Array.isArray(data.steel)) {
    for (const s of data.steel) if (s && s.id) await d.put('steel', s);
  }
  if (Array.isArray(data.site)) {
    for (const s of data.site) if (s && s.id) await d.put('site', s);
  }
}
