import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';
import type { SteelCalc, ContractorProfile } from '../types';
import { fmtDate } from '../lib/defaults';
import { calcSteelEntry, round2 } from '../lib/calc';
import notoKn from '../assets/fonts/NotoSansKannada.ttf';

Font.register({ family: 'NotoSansKannada', src: notoKn });
Font.registerHyphenationCallback(word => [word]);

const styles = StyleSheet.create({
  page: { padding: 28, fontSize: 9.5, fontFamily: 'NotoSansKannada', color: '#1c1917' },
  topLine: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  topSmall: { fontSize: 8.5, color: '#44403c' },
  header: { borderBottomWidth: 2, borderBottomColor: '#92400e', paddingBottom: 8, marginBottom: 8, alignItems: 'center' },
  bizName: { fontSize: 20, fontWeight: 700, color: '#78350f' },
  bizAddr: { fontSize: 8.5, marginTop: 3, textAlign: 'center', color: '#44403c', maxWidth: 420 },
  title: { marginTop: 6, backgroundColor: '#44403c', color: '#fff', paddingVertical: 3, paddingHorizontal: 14, fontSize: 11, fontWeight: 700, letterSpacing: 1 },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1, borderColor: '#e7e5e4', marginTop: 8 },
  infoCell: { width: '50%', padding: 5, borderBottomWidth: 1, borderBottomColor: '#e7e5e4', borderRightWidth: 1, borderRightColor: '#e7e5e4' },
  infoLabel: { fontSize: 7.5, color: '#78716c' },
  infoVal: { fontSize: 9.5, marginTop: 1 },
  table: { marginTop: 10, borderWidth: 1, borderColor: '#a8a29e' },
  thRow: { flexDirection: 'row', backgroundColor: '#f5f5f4', borderBottomWidth: 1, borderBottomColor: '#a8a29e' },
  trRow: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: '#d6d3d1', minHeight: 20 },
  th: { padding: 4, fontSize: 7.5, fontWeight: 700, color: '#292524', borderRightWidth: 0.5, borderRightColor: '#a8a29e' },
  td: { padding: 4, fontSize: 8.5, borderRightWidth: 0.5, borderRightColor: '#d6d3d1' },
  cSm: { width: 32, textAlign: 'center' },
  cMd: { width: 55, textAlign: 'right' },
  cBar: { width: 55, textAlign: 'center' },
  cFlex: { flex: 1 },
  totalsBox: { marginTop: 10, alignSelf: 'flex-end', width: 260, borderWidth: 1, borderColor: '#a8a29e' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 4, borderBottomWidth: 0.5, borderBottomColor: '#d6d3d1' },
  totalRowFinal: { flexDirection: 'row', justifyContent: 'space-between', padding: 5, backgroundColor: '#fef3c7' },
  totalLabel: { fontSize: 9 },
  totalVal: { fontSize: 9, fontWeight: 700 },
  note: { marginTop: 10, fontSize: 7.5, color: '#78716c' },
  footer: { marginTop: 30, flexDirection: 'row', justifyContent: 'space-between' },
  signBox: { width: 180, alignItems: 'center' },
  signLine: { borderTopWidth: 1, borderTopColor: '#44403c', width: '100%', marginTop: 30, paddingTop: 4, textAlign: 'center', fontSize: 9, fontWeight: 700 },
  signSub: { fontSize: 7.5, color: '#78716c', marginTop: 2 },
});

export function SteelPdfDoc({ calc, profile }: { calc: SteelCalc; profile: ContractorProfile }) {
  const rows = calc.entries.map(e => ({ ...e, c: calcSteelEntry(e) }));
  const totalLen = round2(rows.reduce((s, r) => s + r.c.totalLengthM, 0));
  const totalWt = round2(rows.reduce((s, r) => s + r.c.weight, 0));
  const cost = round2(totalWt * (calc.ratePerKg || 0));
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.topLine}>
          <Text style={styles.topSmall}>GSTIN: {profile.gstin}</Text>
          <Text style={styles.topSmall}>Mo: {profile.mobile}</Text>
        </View>
        <View style={styles.header}>
          <Text style={styles.bizName}>{profile.businessName}</Text>
          <Text style={styles.bizAddr}>{profile.address}</Text>
          <Text style={styles.title}>STEEL MEASUREMENT REPORT / ಕಬ್ಬಿಣ ಮಾಪನ ವರದಿ</Text>
        </View>
        <View style={styles.infoGrid}>
          <View style={styles.infoCell}><Text style={styles.infoLabel}>Project Name / ಯೋಜನೆ</Text><Text style={styles.infoVal}>{calc.projectName || '-'}</Text></View>
          <View style={styles.infoCell}><Text style={styles.infoLabel}>Date / ದಿನಾಂಕ</Text><Text style={styles.infoVal}>{fmtDate(calc.date)}</Text></View>
          <View style={styles.infoCell}><Text style={styles.infoLabel}>Customer Name / ಗ್ರಾಹಕ</Text><Text style={styles.infoVal}>{calc.customerName || '-'}</Text></View>
          <View style={styles.infoCell}><Text style={styles.infoLabel}>Work Description / ಕೆಲಸ</Text><Text style={styles.infoVal}>{calc.workDescription || '-'}</Text></View>
        </View>

        <View style={styles.table}>
          <View style={styles.thRow}>
            <Text style={[styles.th, styles.cSm]}>Sl.</Text>
            <Text style={[styles.th, styles.cBar]}>Bar Mark</Text>
            <Text style={[styles.th, styles.cMd]}>Dia (mm)</Text>
            <Text style={[styles.th, styles.cSm]}>Nos</Text>
            <Text style={[styles.th, styles.cMd]}>Cut Len (m)</Text>
            <Text style={[styles.th, styles.cMd]}>Total Len (m)</Text>
            <Text style={[styles.th, styles.cMd]}>Unit Wt (kg/m)</Text>
            <Text style={[styles.th, { width: 70, textAlign: 'right', borderRightWidth: 0 }]}>Weight (kg)</Text>
          </View>
          {rows.map((r, i) => (
            <View style={styles.trRow} key={r.id} wrap={false}>
              <Text style={[styles.td, styles.cSm]}>{i + 1}</Text>
              <Text style={[styles.td, styles.cBar]}>{r.barMark || '-'}</Text>
              <Text style={[styles.td, styles.cMd]}>{r.c.dia}</Text>
              <Text style={[styles.td, styles.cSm]}>{r.numRods}</Text>
              <Text style={[styles.td, styles.cMd]}>{r.cuttingLengthM.toFixed(3)}</Text>
              <Text style={[styles.td, styles.cMd]}>{r.c.totalLengthM.toFixed(3)}</Text>
              <Text style={[styles.td, styles.cMd]}>{r.c.unitWeight.toFixed(3)}</Text>
              <Text style={[styles.td, { width: 70, textAlign: 'right', borderRightWidth: 0 }]}>{r.c.weight.toFixed(2)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totalsBox}>
          <View style={styles.totalRow}><Text style={styles.totalLabel}>Total Length (m)</Text><Text style={styles.totalVal}>{totalLen.toFixed(3)}</Text></View>
          <View style={styles.totalRow}><Text style={styles.totalLabel}>Total Weight (kg)</Text><Text style={styles.totalVal}>{totalWt.toFixed(2)}</Text></View>
          <View style={styles.totalRow}><Text style={styles.totalLabel}>Rate per Kg (Rs)</Text><Text style={styles.totalVal}>{(calc.ratePerKg||0).toFixed(2)}</Text></View>
          <View style={styles.totalRowFinal}><Text style={[styles.totalLabel, { fontWeight: 700 }]}>Steel Cost</Text><Text style={[styles.totalVal, { fontSize: 11 }]}>Rs. {cost.toFixed(2)}</Text></View>
        </View>

        <Text style={styles.note}>* Weight calculated by formula: d²/162 (kg/m). Manual weight used where entered. Bend/hook/lap as per approved structural drawings.</Text>

        <View style={styles.footer}>
          <View style={styles.signBox}>
            <Text style={styles.signLine}>Engineer Signature</Text>
            <Text style={styles.signSub}>ಎಂಜಿನಿಯರ್ ಸಹಿ</Text>
          </View>
          <View style={styles.signBox}>
            <Text style={styles.signLine}>Contractor Signature</Text>
            <Text style={styles.signSub}>ಕಂಟ್ರಾಕ್ಟರ್ ಸಹಿ</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
