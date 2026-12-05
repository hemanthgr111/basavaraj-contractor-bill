export type Lang = 'kn' | 'en';

export interface ContractorProfile {
  contractorName: string;
  businessName: string;
  gstin: string;
  mobile: string;
  address: string;
}

export interface WorkItem {
  id: string;
  description: string;
  unit: string;
  quantity: number;
  rate: number;
}

export interface Bill {
  id: string;
  billNumber: string;
  referenceNumber: string;
  billDate: string;
  customerName: string;
  customerAddress: string;
  customerGstin: string;
  workOrderNumber: string;
  dateOfCompletion: string;
  nameOfWork: string;
  scheduleStart: string;
  scheduleEnd: string;
  items: WorkItem[];
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  applyGst: boolean;
  gstType: 'intra' | 'inter';
  roundOff: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface SteelEntry {
  id: string;
  barMark: string;
  diameter: number;
  customDiameter?: number;
  numRods: number;
  lengthValue: number;
  lengthUnit: 'ft' | 'in' | 'mm' | 'cm' | 'm';
  cuttingLengthM: number; // final cutting length in meters
  shape: 'straight' | 'L' | 'U' | 'crank' | 'stirrup' | 'custom';
  straightLength: number;
  bendLength: number;
  hookLength: number;
  lapLength: number;
  numBends: number;
  additionalLength: number;
  shapeUnit: 'ft' | 'in' | 'mm' | 'cm' | 'm';
  manualWeight?: number; // if entered
}

export interface SteelCalc {
  id: string;
  projectName: string;
  workDescription: string;
  customerName: string;
  date: string;
  ratePerKg: number;
  entries: SteelEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface DressingEntry { id: string; description: string; length: number; width: number; }
export interface PccEntry { id: string; description: string; length: number; width: number; thickness: number; }
export interface RccEntry { id: string; component: string; length: number; width: number; height: number; number: number; }
export interface ShutteringEntry { id: string; description: string; length: number; height: number; number: number; }
export interface SteelWorkEntry { id: string; type: string; length: number; numBars: number; numSets: number; weightFactor: number; }
export interface PocketEntry { id: string; description: string; numPockets: number; qtyPerPocket: number; }
export interface MaterialRow { id: string; name: string; nameKn: string; unit: string; available: number; issued: number; consumed: number; }
export interface SiteReportItem { id: string; description: string; unit: string; quantity: number; rate: number; }

export interface SiteMeasurement {
  id: string;
  projectName: string;
  customerName: string;
  date: string;
  location: string;
  dressing: DressingEntry[];
  pcc: PccEntry[];
  rcc: RccEntry[];
  shuttering: ShutteringEntry[];
  steelWork: SteelWorkEntry[];
  pocket: PocketEntry[];
  materials: MaterialRow[];
  reportItems: SiteReportItem[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export const UNITS = ['M²', 'M³', 'Kg', 'EA', 'Sq.ft', 'Cft', 'Rft', 'Nos'] as const;
export const ROD_DIAMETERS = [6, 8, 10, 12, 16, 20, 25, 28, 32] as const;
export const LENGTH_UNITS = [
  { value: 'ft', labelKn: 'ಅಡಿ (ft)', labelEn: 'Feet' },
  { value: 'in', labelKn: 'ಇಂಚು (in)', labelEn: 'Inches' },
  { value: 'mm', labelKn: 'ಮಿ.ಮೀ (mm)', labelEn: 'Millimetres' },
  { value: 'cm', labelKn: 'ಸೆಂ.ಮೀ (cm)', labelEn: 'Centimetres' },
  { value: 'm', labelKn: 'ಮೀಟರ್ (m)', labelEn: 'Metres' },
] as const;

export const COMMON_WORK_ITEMS = [
  'Excavation', 'Dressing', 'PCC', 'RCC', 'Dismantling', 'Shuttering',
  'Brick Work', 'Plastering', 'Pole Fixing', 'Reinforcement Steel', 'Soling',
  'Insert Plate Fixing', 'Windows Fixing', 'Doors Fixing', 'Ventilator Fixing',
  'Channel Fixing', 'Backfilling', 'Earth Forming', 'Whitewash', 'Pocket Fixing'
] as const;
