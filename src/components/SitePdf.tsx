import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';
import type { SiteMeasurement, ContractorProfile } from '../types';
import { fmtDate } from '../lib/defaults';
import { round2, round3 } from '../lib/calc';
import notoKn from '../assets/fonts/NotoSansKannada.ttf';

Font.register({ family: 'NotoSansKannada', src: notoKn });
Font.registerHyphenationCallback(word => [word]);

const s = StyleSheet.create({
  page: { padding: 24, fontSize: 9, fontFamily: 'NotoSansKannada', color: '#1c1917' },
  top: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  topSmall: { fontSize: 8, color: '#44403c' },
  header: { borderBottomWidth: 2, borderBottomColor: '#92400e', paddingBottom: 6, marginBottom: 6, alignItems: 'center' },
  biz: { fontSize: 18, fontWeight: 700, color: '#78350f' },
  addr: { fontSize: 8, marginTop: 2, textAlign: 'center', color: '#44403c', maxWidth: 420 },
  title: { marginTop: 5, backgroundColor: '#065f46', color: '#fff', paddingVertical: 3, paddingHorizontal: 12, fontSize: 10, fontWeight: 700 },
  info: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1, borderColor: '#e7e5e4', marginTop: 6, marginBottom: 6 },
  cell: { width: '50%', padding: 4, borderBottomWidth: 1, borderBottomColor: '#e7e5e4', borderRightWidth: 1, borderRightColor: '#e7e5e4' },
  lbl: { fontSize: 7, color: '#78716c' },
  val: { fontSize: 9, marginTop: 1 },
  sec: { fontSize: 9, fontWeight: 700, color: '#78350f', marginTop: 8, marginBottom: 3 },
  table: { borderWidth: 1, borderColor: '#a8a29e' },
  thRow: { flexDirection: 'row', backgroundColor: '#f5f5f4', borderBottomWidth: 1, borderBottomColor: '#a8a29e' },
  tr: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: '#d6d3d1', minHeight: 16 },
  th: { padding: 3, fontSize: 7, fontWeight: 700, borderRightWidth: 0.5, borderRightColor: '#a8a29e' },
  td: { padding: 3, fontSize: 8, borderRightWidth: 0.5, borderRightColor: '#d6d3d1' },
  r: { textAlign: 'right' },
  c: { textAlign: 'center' },
  totalLine: { marginTop: 2, fontSize: 8.5, fontWeight: 700, textAlign: 'right', color: '#78350f' },
  footer: { marginTop: 24, flexDirection: 'row', justifyContent: 'space-between' },
  sign: { width: 170, alignItems: 'center' },
  signLine: { borderTopWidth: 1, borderTopColor: '#44403c', width: '100%', marginTop: 26, paddingTop: 3, textAlign: 'center', fontSize: 8.5, fontWeight: 700 },
  signSub: { fontSize: 7, color: '#78716c', marginTop: 2 },
  note: { marginTop: 8, fontSize: 7, color: '#78716c' },
});
const n = (v: any) => { const x = parseFloat(v); return isFinite(x) ? x : 0; };

export function SitePdfDoc({ m, profile }: { m: SiteMeasurement; profile: ContractorProfile }) {
  const dressing = m.dressing.map(r => ({ ...r, area: round3(n(r.length) * n(r.width)) }));
  const dressingT = round3(dressing.reduce((a, r) => a + r.area, 0));
  const pcc = m.pcc.map(r => ({ ...r, vol: round3(n(r.length) * n(r.width) * n(r.thickness)) }));
  const pccT = round3(pcc.reduce((a, r) => a + r.vol, 0));
  const rcc = m.rcc.map(r => ({ ...r, vol: round3(n(r.length) * n(r.width) * n(r.height) * n(r.number)) }));
  const rccT = round3(rcc.reduce((a, r) => a + r.vol, 0));
  const shut = m.shuttering.map(r => ({ ...r, area: round3(n(r.length) * n(r.height) * n(r.number)) }));
  const shutT = round3(shut.reduce((a, r) => a + r.area, 0));
  const steel = m.steelWork.map(r => ({ ...r, wt: round2(n(r.length) * n(r.numBars) * n(r.numSets) * n(r.weightFactor)) }));
  const steelT = round2(steel.reduce((a, r) => a + r.wt, 0));
  const pocket = m.pocket.map(r => ({ ...r, total: round2(n(r.numPockets) * n(r.qtyPerPocket)) }));
  const pocketT = round2(pocket.reduce((a, r) => a + r.total, 0));
  const materials = m.materials.map(r => ({ ...r, balance: round2(n(r.available) - n(r.consumed)) }));
  const report = m.reportItems.map(r => ({ ...r, amount: round2(n(r.quantity) * n(r.rate)) }));
  const reportT = round2(report.reduce((a, r) => a + r.amount, 0));

  const Row = ({ cells, widths, bold }: { cells: string[]; widths: number[]; bold?: boolean }) => (
    <View style={s.tr}>
      {cells.map((c, i) => <Text key={i} style={[s.td, { width: widths[i], textAlign: i === 0 ? 'center' : (i >= cells.length - 2 || typeof c === 'string' && /^[\d.\-]+$/.test(c) ? 'right' : 'left'), fontWeight: bold ? 700 : 400, borderRightWidth: i === cells.length - 1 ? 0 : 0.5 }]}>{c}</Text>)}
    </View>
  );

  return (
    <Document>
      <Page size="A4" style={s.page}>
        <View style={s.top}><Text style={s.topSmall}>GSTIN: {profile.gstin}</Text><Text style={s.topSmall}>Mo: {profile.mobile}</Text></View>
        <View style={s.header}>
          <Text style={s.biz}>{profile.businessName}</Text>
          <Text style={s.addr}>{profile.address}</Text>
          <Text style={s.title}>SITE MEASUREMENT & MATERIAL REPORT / ಸೈಟ್ ಮಾಪನ ವರದಿ</Text>
        </View>
        <View style={s.info}>
          <View style={s.cell}><Text style={s.lbl}>Project / ಯೋಜನೆ</Text><Text style={s.val}>{m.projectName || '-'}</Text></View>
          <View style={s.cell}><Text style={s.lbl}>Date / ದಿನಾಂಕ</Text><Text style={s.val}>{fmtDate(m.date)}</Text></View>
          <View style={s.cell}><Text style={s.lbl}>Customer / ಗ್ರಾಹಕ</Text><Text style={s.val}>{m.customerName || '-'}</Text></View>
          <View style={s.cell}><Text style={s.lbl}>Location / ಸ್ಥಳ</Text><Text style={s.val}>{m.location || '-'}</Text></View>
        </View>

        <Text style={s.sec}>A. Dressing (L x W = m2)</Text>
        <View style={s.table}>
          <View style={s.thRow}>{['Sl','Description','L (m)','W (m)','Area (m2)'].map((h,i)=><Text key={i} style={[s.th,{width:[25,200,70,70,75][i], textAlign:i>=2?'right':'left', borderRightWidth:i===4?0:0.5}]}>{h}</Text>)}</View>
          {dressing.map((r,i)=><Row key={r.id} widths={[25,200,70,70,75]} cells={[String(i+1),r.description,r.length.toFixed(3),r.width.toFixed(3),r.area.toFixed(3)]} />)}
        </View>
        <Text style={s.totalLine}>Total Dressing: {dressingT.toFixed(3)} m2</Text>

        <Text style={s.sec}>B. P.C.C. (L x W x T = m3)</Text>
        <View style={s.table}>
          <View style={s.thRow}>{['Sl','Description','L','W','T','Vol (m3)'].map((h,i)=><Text key={i} style={[s.th,{width:[25,170,60,60,55,70][i], textAlign:i>=2?'right':'left', borderRightWidth:i===5?0:0.5}]}>{h}</Text>)}</View>
          {pcc.map((r,i)=><Row key={r.id} widths={[25,170,60,60,55,70]} cells={[String(i+1),r.description,r.length.toFixed(3),r.width.toFixed(3),r.thickness.toFixed(3),r.vol.toFixed(3)]} />)}
        </View>
        <Text style={s.totalLine}>Total PCC: {pccT.toFixed(3)} m3</Text>

        <Text style={s.sec}>C. R.C.C. (L x W x H x Nos = m3)</Text>
        <View style={s.table}>
          <View style={s.thRow}>{['Sl','Component','L','W','H','Nos','Vol (m3)'].map((h,i)=><Text key={i} style={[s.th,{width:[25,100,60,55,55,40,70][i], textAlign:i>=2?'right':'left', borderRightWidth:i===6?0:0.5}]}>{h}</Text>)}</View>
          {rcc.map((r,i)=><Row key={r.id} widths={[25,100,60,55,55,40,70]} cells={[String(i+1),r.component,r.length.toFixed(3),r.width.toFixed(3),r.height.toFixed(3),String(r.number),r.vol.toFixed(3)]} />)}
        </View>
        <Text style={s.totalLine}>Total RCC: {rccT.toFixed(3)} m3</Text>

        <Text style={s.sec}>D. Shuttering (L x H x Nos = m2)</Text>
        <View style={s.table}>
          <View style={s.thRow}>{['Sl','Description','L','H','Nos','Area (m2)'].map((h,i)=><Text key={i} style={[s.th,{width:[25,170,65,65,45,70][i], textAlign:i>=2?'right':'left', borderRightWidth:i===5?0:0.5}]}>{h}</Text>)}</View>
          {shut.map((r,i)=><Row key={r.id} widths={[25,170,65,65,45,70]} cells={[String(i+1),r.description,r.length.toFixed(3),r.height.toFixed(3),String(r.number),r.area.toFixed(3)]} />)}
        </View>
        <Text style={s.totalLine}>Total Shuttering: {shutT.toFixed(3)} m2</Text>

        <Text style={s.sec}>E. Steel Work (L x Bars x Sets x Factor = kg)</Text>
        <View style={s.table}>
          <View style={s.thRow}>{['Sl','Type','L(m)','Bars','Sets','Factor','Wt(kg)'].map((h,i)=><Text key={i} style={[s.th,{width:[25,120,60,45,45,60,70][i], textAlign:i>=2?'right':'left', borderRightWidth:i===6?0:0.5}]}>{h}</Text>)}</View>
          {steel.map((r,i)=><Row key={r.id} widths={[25,120,60,45,45,60,70]} cells={[String(i+1),r.type,r.length.toFixed(3),String(r.numBars),String(r.numSets),r.weightFactor.toFixed(3),r.wt.toFixed(2)]} />)}
        </View>
        <Text style={s.totalLine}>Total Steel: {steelT.toFixed(2)} kg</Text>

        <Text style={s.sec}>F. Pocket Fixing</Text>
        <View style={s.table}>
          <View style={s.thRow}>{['Sl','Description','Pockets','Qty/Pocket','Total'].map((h,i)=><Text key={i} style={[s.th,{width:[25,200,70,70,75][i], textAlign:i>=2?'right':'left', borderRightWidth:i===4?0:0.5}]}>{h}</Text>)}</View>
          {pocket.map((r,i)=><Row key={r.id} widths={[25,200,70,70,75]} cells={[String(i+1),r.description,String(r.numPockets),String(r.qtyPerPocket),r.total.toFixed(2)]} />)}
        </View>
        <Text style={s.totalLine}>Total Pockets: {pocketT.toFixed(2)}</Text>
      </Page>

      <Page size="A4" style={s.page}>
        <Text style={[s.sec, { marginTop: 0 }]}>Material Issue / Consumption / Balance</Text>
        <View style={s.table}>
          <View style={s.thRow}>{['Sl','Material','Unit','Available','Issued','Consumed','Balance'].map((h,i)=><Text key={i} style={[s.th,{width:[25,140,50,65,60,65,70][i], textAlign:i>=3?'right':'left', borderRightWidth:i===6?0:0.5}]}>{h}</Text>)}</View>
          {materials.map((r,i)=><Row key={r.id} widths={[25,140,50,65,60,65,70]} cells={[String(i+1),r.name||r.nameKn,r.unit,r.available.toFixed(2),r.issued.toFixed(2),r.consumed.toFixed(2),r.balance.toFixed(2)]} />)}
        </View>
        <Text style={s.note}>Balance = Available - Consumed</Text>

        <Text style={s.sec}>Site Work Calculation Report</Text>
        <View style={s.table}>
          <View style={s.thRow}>{['Sl','Description','Unit','Qty','Rate (Rs)','Amount (Rs)'].map((h,i)=><Text key={i} style={[s.th,{width:[25,180,50,60,75,85][i], textAlign:i>=3?'right':'left', borderRightWidth:i===5?0:0.5}]}>{h}</Text>)}</View>
          {report.map((r,i)=><Row key={r.id} widths={[25,180,50,60,75,85]} cells={[String(i+1),r.description,r.unit,r.quantity.toFixed(3),r.rate.toFixed(2),r.amount.toFixed(2)]} />)}
          {report.length === 0 && <Row widths={[25,180,50,60,75,85]} cells={['1','-','-','-','-','-']} />}
        </View>
        <Text style={[s.totalLine, { fontSize: 11, marginTop: 6 }]}>TOTAL: Rs. {reportT.toFixed(2)}</Text>

        <View style={s.footer}>
          <View style={s.sign}><Text style={s.signLine}>Engineer Signature</Text><Text style={s.signSub}>ಎಂಜಿನಿಯರ್ ಸಹಿ</Text></View>
          <View style={s.sign}><Text style={s.signLine}>Contractor Signature</Text><Text style={s.signSub}>ಕಂಟ್ರಾಕ್ಟರ್ ಸಹಿ</Text></View>
        </View>
      </Page>
    </Document>
  );
}
