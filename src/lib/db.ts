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

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function asStr(v: unknown, max = 500): string {
  if (typeof v === 'string') return v.slice(0, max);
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return '';
}
function asNum(v: unknown): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? parseFloat(v) : NaN;
  return Number.isFinite(n) ? n : 0;
}
function asId(v: unknown): string | null {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  const s = String(v).trim().slice(0, 80);
  return s ? s : null;
}
function asArr(v: unknown): unknown[] { return Array.isArray(v) ? v : []; }
function cap<T>(arr: T[], max: number): T[] { return arr.length > max ? arr.slice(0, max) : arr; }

function sanitizeProfile(v: unknown): ContractorProfile {
  const o = isObj(v) ? v : {};
  return {
    contractorName: asStr(o.contractorName, 120) || DEFAULT_PROFILE.contractorName,
    businessName: asStr(o.businessName, 120) || DEFAULT_PROFILE.businessName,
    gstin: asStr(o.gstin, 40) || DEFAULT_PROFILE.gstin,
    mobile: asStr(o.mobile, 40) || DEFAULT_PROFILE.mobile,
    address: asStr(o.address, 400) || DEFAULT_PROFILE.address,
  };
}

function sanitizeWorkItem(v: unknown) {
  if (!isObj(v)) return null;
  const id = asId(v.id) ?? cryptoId();
  return { id, description: asStr(v.description, 200), unit: asStr(v.unit, 40) || 'Nos', quantity: asNum(v.quantity), rate: asNum(v.rate) };
}
function cryptoId() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }

function sanitizeBill(v: unknown): Bill | null {
  if (!isObj(v)) return null;
  const id = asId(v.id);
  if (!id) return null;
  const items = cap(asArr(v.items).map(sanitizeWorkItem).filter(Boolean), 500) as Bill['items'];
  return {
    id,
    billNumber: asStr(v.billNumber, 60),
    referenceNumber: asStr(v.referenceNumber, 60),
    billDate: asStr(v.billDate, 20),
    customerName: asStr(v.customerName, 200),
    customerAddress: asStr(v.customerAddress, 400),
    customerGstin: asStr(v.customerGstin, 40),
    workOrderNumber: asStr(v.workOrderNumber, 80),
    dateOfCompletion: asStr(v.dateOfCompletion, 20),
    nameOfWork: asStr(v.nameOfWork, 300),
    scheduleStart: asStr(v.scheduleStart, 20),
    scheduleEnd: asStr(v.scheduleEnd, 20),
    items: items.length ? items : [],
    cgstRate: asNum(v.cgstRate),
    sgstRate: asNum(v.sgstRate),
    igstRate: asNum(v.igstRate),
    applyGst: Boolean(v.applyGst),
    gstType: v.gstType === 'inter' ? 'inter' : 'intra',
    roundOff: asNum(v.roundOff),
    notes: asStr(v.notes, 500),
    createdAt: asStr(v.createdAt, 40) || new Date().toISOString(),
    updatedAt: asStr(v.updatedAt, 40) || new Date().toISOString(),
  };
}

function sanitizeSteelEntry(v: unknown) {
  if (!isObj(v)) return null;
  const id = asId(v.id) ?? cryptoId();
  const shape = (['straight','L','U','crank','stirrup','custom'] as const).includes(v.shape as any) ? v.shape as any : 'straight';
  const unit = (['ft','in','mm','cm','m'] as const).includes(v.lengthUnit as any) ? v.lengthUnit as any : 'm';
  const sUnit = (['ft','in','mm','cm','m'] as const).includes(v.shapeUnit as any) ? v.shapeUnit as any : 'm';
  return {
    id, barMark: asStr(v.barMark, 40), diameter: asNum(v.diameter), customDiameter: asNum(v.customDiameter) || undefined,
    numRods: asNum(v.numRods), lengthValue: asNum(v.lengthValue), lengthUnit: unit,
    cuttingLengthM: asNum(v.cuttingLengthM), shape,
    straightLength: asNum(v.straightLength), bendLength: asNum(v.bendLength), hookLength: asNum(v.hookLength),
    lapLength: asNum(v.lapLength), numBends: asNum(v.numBends), additionalLength: asNum(v.additionalLength),
    shapeUnit: sUnit, manualWeight: v.manualWeight === undefined || v.manualWeight === null || v.manualWeight === '' ? undefined : asNum(v.manualWeight),
  };
}
function sanitizeSteel(v: unknown): SteelCalc | null {
  if (!isObj(v)) return null;
  const id = asId(v.id); if (!id) return null;
  const entries = cap(asArr(v.entries).map(sanitizeSteelEntry).filter(Boolean), 1000) as SteelCalc['entries'];
  return {
    id, projectName: asStr(v.projectName, 200), workDescription: asStr(v.workDescription, 300),
    customerName: asStr(v.customerName, 200), date: asStr(v.date, 20), ratePerKg: asNum(v.ratePerKg),
    entries, createdAt: asStr(v.createdAt, 40) || new Date().toISOString(), updatedAt: asStr(v.updatedAt, 40) || new Date().toISOString(),
  };
}

function sanitizeSite(v: unknown): SiteMeasurement | null {
  if (!isObj(v)) return null;
  const id = asId(v.id); if (!id) return null;
  const mapRow = (r: unknown, keys: string[]) => {
    if (!isObj(r)) return null;
    const out: any = { id: asId(r.id) ?? cryptoId() };
    for (const k of keys) {
      const val = r[k];
      if (typeof val === 'number' || (typeof val === 'string' && val.trim() !== '' && !Number.isNaN(Number(val)) && ['length','width','thickness','height','number','numPockets','qtyPerPocket','numBars','numSets','weightFactor','available','issued','consumed','quantity','rate'].includes(k))) out[k] = asNum(val);
      else out[k] = asStr(val, 200);
    }
    return out;
  };
  const dressing = cap(asArr(v.dressing).map(r => mapRow(r, ['description','length','width'])).filter(Boolean), 500) as SiteMeasurement['dressing'];
  const pcc = cap(asArr(v.pcc).map(r => mapRow(r, ['description','length','width','thickness'])).filter(Boolean), 500) as SiteMeasurement['pcc'];
  const rcc = cap(asArr(v.rcc).map(r => mapRow(r, ['component','length','width','height','number'])).filter(Boolean), 500) as SiteMeasurement['rcc'];
  const shuttering = cap(asArr(v.shuttering).map(r => mapRow(r, ['description','length','height','number'])).filter(Boolean), 500) as SiteMeasurement['shuttering'];
  const steelWork = cap(asArr(v.steelWork).map(r => mapRow(r, ['type','length','numBars','numSets','weightFactor'])).filter(Boolean), 1000) as SiteMeasurement['steelWork'];
  const pocket = cap(asArr(v.pocket).map(r => mapRow(r, ['description','numPockets','qtyPerPocket'])).filter(Boolean), 500) as SiteMeasurement['pocket'];
  const materials = cap(asArr(v.materials).map(r => mapRow(r, ['name','nameKn','unit','available','issued','consumed'])).filter(Boolean), 200) as SiteMeasurement['materials'];
  const reportItems = cap(asArr(v.reportItems).map(r => mapRow(r, ['description','unit','quantity','rate'])).filter(Boolean), 500) as SiteMeasurement['reportItems'];
  return {
    id, projectName: asStr(v.projectName, 200), customerName: asStr(v.customerName, 200), date: asStr(v.date, 20), location: asStr(v.location, 200),
    dressing, pcc, rcc, shuttering, steelWork, pocket, materials, reportItems,
    notes: asStr(v.notes, 1000), createdAt: asStr(v.createdAt, 40) || new Date().toISOString(), updatedAt: asStr(v.updatedAt, 40) || new Date().toISOString(),
  };
}

export async function getProfile(): Promise<ContractorProfile> {
  const p = await (await db()).get('settings', 'profile');
  return sanitizeProfile(p);
}
export async function saveProfile(p: ContractorProfile) {
  await (await db()).put('settings', sanitizeProfile(p), 'profile');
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

export interface BackupImportResult { bills: number; steel: number; site: number; profile: boolean; warnings: string[]; }

export async function importBackup(raw: unknown): Promise<BackupImportResult> {
  if (!isObj(raw)) throw new Error('Invalid backup file format.');
  const version = raw.version;
  if (version !== 1 && version !== 2) {
    // allow if it looks like our backup (has known keys) but be strict otherwise
    const looksLike = Array.isArray(raw.bills) || Array.isArray(raw.steel) || Array.isArray(raw.site) || isObj(raw.profile);
    if (!looksLike) throw new Error('Unsupported backup version/format.');
  }
  const result: BackupImportResult = { bills: 0, steel: 0, site: 0, profile: false, warnings: [] };
  const d = await db();

  if (raw.profile !== undefined) {
    if (isObj(raw.profile)) { await saveProfile(sanitizeProfile(raw.profile)); result.profile = true; }
    else result.warnings.push('Profile skipped (invalid format).');
  }
  if (raw.bills !== undefined) {
    if (!Array.isArray(raw.bills)) result.warnings.push('Bills skipped (invalid format).');
    else {
      for (const b of cap(raw.bills, 5000)) {
        const s = sanitizeBill(b);
        if (s) { await d.put('bills', s); result.bills++; }
      }
    }
  }
  if (raw.steel !== undefined) {
    if (!Array.isArray(raw.steel)) result.warnings.push('Steel records skipped (invalid format).');
    else {
      for (const s0 of cap(raw.steel, 5000)) {
        const s = sanitizeSteel(s0);
        if (s) { await d.put('steel', s); result.steel++; }
      }
    }
  }
  if (raw.site !== undefined) {
    if (!Array.isArray(raw.site)) result.warnings.push('Site records skipped (invalid format).');
    else {
      for (const s0 of cap(raw.site, 5000)) {
        const s = sanitizeSite(s0);
        if (s) { await d.put('site', s); result.site++; }
      }
    }
  }
  if (!result.profile && result.bills === 0 && result.steel === 0 && result.site === 0 && result.warnings.length === 0) {
    throw new Error('No valid backup data found.');
  }
  return result;
}
