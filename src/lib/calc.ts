export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function round3(n: number): number {
  return Math.round((n + Number.EPSILON) * 1000) / 1000;
}

export function calcAmount(qty: number, rate: number): number {
  return round2((qty || 0) * (rate || 0));
}

export function toMetres(value: number, unit: string): number {
  const v = value || 0;
  switch (unit) {
    case 'ft': return v * 0.3048;
    case 'in': return v * 0.0254;
    case 'mm': return v * 0.001;
    case 'cm': return v * 0.01;
    case 'm': return v;
    default: return v;
  }
}

export function unitWeightPerMetre(diameterMm: number): number {
  // Standard formula: d^2 / 162 (kg/m)
  const d = diameterMm || 0;
  return round3((d * d) / 162);
}

export function steelWeightKg(totalLengthM: number, diameterMm: number): number {
  return round2(totalLengthM * unitWeightPerMetre(diameterMm));
}

export function calcSteelEntry(entry: {
  diameter: number; customDiameter?: number; numRods: number; cuttingLengthM: number; manualWeight?: number;
}) {
  const dia = (entry.diameter === 0 ? (entry.customDiameter || 0) : entry.diameter);
  const totalLengthM = round3((entry.numRods || 0) * (entry.cuttingLengthM || 0));
  const uw = unitWeightPerMetre(dia);
  const theoreticalWeight = round2(totalLengthM * uw);
  const weight = (entry.manualWeight !== undefined && entry.manualWeight !== null && entry.manualWeight !== 0)
    ? round2(entry.manualWeight)
    : theoreticalWeight;
  return { dia, totalLengthM, unitWeight: uw, theoreticalWeight, weight };
}

export function computeShapeCuttingLengthM(parts: {
  straightLength: number; bendLength: number; hookLength: number; lapLength: number;
  numBends: number; additionalLength: number; shapeUnit: string;
}) {
  const u = parts.shapeUnit || 'm';
  const straight = toMetres(parts.straightLength || 0, u);
  const bend = toMetres(parts.bendLength || 0, u) * (parts.numBends || 0);
  const hook = toMetres(parts.hookLength || 0, u);
  const lap = toMetres(parts.lapLength || 0, u);
  const add = toMetres(parts.additionalLength || 0, u);
  return round3(straight + bend + hook + lap + add);
}

export function numberToWordsIndian(num: number): string {
  if (!isFinite(num)) return '';
  const n = Math.floor(Math.abs(num));
  if (n === 0) return 'Zero';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (x: number) => x < 20 ? ones[x] : tens[Math.floor(x / 10)] + (x % 10 ? ' ' + ones[x % 10] : '');
  let s = '';
  let rem = n;
  const crore = Math.floor(rem / 10000000); rem %= 10000000;
  const lakh = Math.floor(rem / 100000); rem %= 100000;
  const thousand = Math.floor(rem / 1000); rem %= 1000;
  const hundred = Math.floor(rem / 100); rem %= 100;
  if (crore) s += two(crore) + ' Crore ';
  if (lakh) s += two(lakh) + ' Lakh ';
  if (thousand) s += two(thousand) + ' Thousand ';
  if (hundred) s += ones[hundred] + ' Hundred ';
  if (rem) s += (s ? 'and ' : '') + two(rem) + ' ';
  return s.trim() + ' Rupees Only';
}
