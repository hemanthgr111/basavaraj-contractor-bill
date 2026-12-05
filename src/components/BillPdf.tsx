import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';
import type { Bill, ContractorProfile } from '../types';
import { fmtDate } from '../lib/defaults';
import { calcAmount, numberToWordsIndian } from '../lib/calc';
import notoKn from '../assets/fonts/NotoSansKannada.ttf';

Font.register({ family: 'NotoSansKannada', src: notoKn });
Font.registerHyphenationCallback(word => [word]);

const styles = StyleSheet.create({
  page: { padding: 28, fontSize: 9.5, fontFamily: 'NotoSansKannada', color: '#1c1917', lineHeight: 1.35 },
  topLine: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  topSmall: { fontSize: 8.5, color: '#44403c' },
  header: { borderBottomWidth: 2, borderBottomColor: '#92400e', paddingBottom: 8, marginBottom: 8, alignItems: 'center' },
  bizName: { fontSize: 20, fontWeight: 700, color: '#78350f', letterSpacing: 0.5 },
  bizAddr: { fontSize: 8.5, marginTop: 3, textAlign: 'center', color: '#44403c', maxWidth: 420 },
  billTitle: { marginTop: 6, backgroundColor: '#92400e', color: '#fff', paddingVertical: 3, paddingHorizontal: 18, fontSize: 12, fontWeight: 700, letterSpacing: 2 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, gap: 10 },
  metaBox: { flex: 1, borderWidth: 1, borderColor: '#e7e5e4', padding: 6 },
  metaLabel: { fontSize: 7.5, color: '#78716c', marginBottom: 1 },
  metaVal: { fontSize: 9.5, fontWeight: 700 },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', borderWidth: 1, borderColor: '#e7e5e4', marginTop: 4 },
  infoCell: { width: '50%', padding: 5, borderBottomWidth: 1, borderBottomColor: '#e7e5e4', borderRightWidth: 1, borderRightColor: '#e7e5e4' },
  infoCellFull: { width: '100%', padding: 5, borderBottomWidth: 1, borderBottomColor: '#e7e5e4' },
  infoLabel: { fontSize: 7.5, color: '#78716c' },
  infoVal: { fontSize: 9.5, marginTop: 1, minHeight: 11 },
  table: { marginTop: 10, borderWidth: 1, borderColor: '#a8a29e' },
  thRow: { flexDirection: 'row', backgroundColor: '#fef3c7', borderBottomWidth: 1, borderBottomColor: '#a8a29e' },
  trRow: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: '#d6d3d1', minHeight: 20 },
  th: { padding: 4, fontSize: 8, fontWeight: 700, color: '#78350f', borderRightWidth: 0.5, borderRightColor: '#a8a29e' },
  td: { padding: 4, fontSize: 9, borderRightWidth: 0.5, borderRightColor: '#d6d3d1' },
  cSl: { width: 28, textAlign: 'center' },
  cDesc: { flex: 1 },
  cUnit: { width: 45, textAlign: 'center' },
  cQty: { width: 55, textAlign: 'right' },
  cRate: { width: 65, textAlign: 'right' },
  cAmt: { width: 75, textAlign: 'right', borderRightWidth: 0 },
  totalsBox: { marginTop: 8, alignSelf: 'flex-end', width: 240, borderWidth: 1, borderColor: '#a8a29e' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 4, borderBottomWidth: 0.5, borderBottomColor: '#d6d3d1' },
  totalRowFinal: { flexDirection: 'row', justifyContent: 'space-between', padding: 5, backgroundColor: '#fef3c7' },
  totalLabel: { fontSize: 9 },
  totalVal: { fontSize: 9, fontWeight: 700 },
  words: { marginTop: 8, padding: 6, borderWidth: 1, borderColor: '#e7e5e4', fontSize: 8.5 },
  wordsLabel: { fontWeight: 700, color: '#78350f' },
  footer: { marginTop: 30, flexDirection: 'row', justifyContent: 'space-between' },
  signBox: { width: 180, alignItems: 'center' },
  signLine: { borderTopWidth: 1, borderTopColor: '#44403c', width: '100%', marginTop: 30, paddingTop: 4, textAlign: 'center', fontSize: 9, fontWeight: 700 },
  signSub: { fontSize: 7.5, color: '#78716c', marginTop: 2 },
});

export function BillPdfDoc({ bill, profile, totals }: { bill: Bill; profile: ContractorProfile; totals: { sub: number; cgst: number; sgst: number; igst: number; grand: number; rounded: number } }) {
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
          <Text style={styles.billTitle}>BILL</Text>
        </View>
        <View style={styles.metaRow}>
          <View style={styles.metaBox}>
            <Text style={styles.metaLabel}>Reference No. / ರೆಫರೆನ್ಸ್ ಸಂಖ್ಯೆ</Text>
            <Text style={styles.metaVal}>{bill.referenceNumber || '-'}</Text>
          </View>
          <View style={styles.metaBox}>
            <Text style={styles.metaLabel}>Date / ದಿನಾಂಕ</Text>
            <Text style={styles.metaVal}>{fmtDate(bill.billDate)}</Text>
          </View>
        </View>
        <View style={styles.infoGrid}>
          <View style={styles.infoCellFull}><Text style={styles.infoLabel}>To / Customer Name / ಗ್ರಾಹಕರ ಹೆಸರು</Text><Text style={styles.infoVal}>{bill.customerName}</Text></View>
          <View style={styles.infoCellFull}><Text style={styles.infoLabel}>Customer Address / ವಿಳಾಸ</Text><Text style={styles.infoVal}>{bill.customerAddress}</Text></View>
          <View style={styles.infoCell}><Text style={styles.infoLabel}>Customer GSTIN</Text><Text style={styles.infoVal}>{bill.customerGstin || '-'}</Text></View>
          <View style={styles.infoCell}><Text style={styles.infoLabel}>Bill No. / ಬಿಲ್ ಸಂಖ್ಯೆ</Text><Text style={styles.infoVal}>{bill.billNumber}</Text></View>
          <View style={styles.infoCell}><Text style={styles.infoLabel}>Work Order No.</Text><Text style={styles.infoVal}>{bill.workOrderNumber || '-'}</Text></View>
          <View style={styles.infoCell}><Text style={styles.infoLabel}>Date of Completion</Text><Text style={styles.infoVal}>{fmtDate(bill.dateOfCompletion) || '-'}</Text></View>
          <View style={styles.infoCellFull}><Text style={styles.infoLabel}>Name of Work / ಕೆಲಸದ ಹೆಸರು</Text><Text style={styles.infoVal}>{bill.nameOfWork || '-'}</Text></View>
          <View style={styles.infoCell}><Text style={styles.infoLabel}>Schedule Start</Text><Text style={styles.infoVal}>{fmtDate(bill.scheduleStart) || '-'}</Text></View>
          <View style={styles.infoCell}><Text style={styles.infoLabel}>Schedule End</Text><Text style={styles.infoVal}>{fmtDate(bill.scheduleEnd) || '-'}</Text></View>
        </View>
        <View style={styles.table}>
          <View style={styles.thRow}>
            <Text style={[styles.th, styles.cSl]}>Sl.</Text>
            <Text style={[styles.th, styles.cDesc]}>Description / ವಿವರಣೆ</Text>
            <Text style={[styles.th, styles.cUnit]}>Unit</Text>
            <Text style={[styles.th, styles.cQty]}>Qty</Text>
            <Text style={[styles.th, styles.cRate]}>Rate (Rs)</Text>
            <Text style={[styles.th, styles.cAmt]}>Amount (Rs)</Text>
          </View>
          {bill.items.map((it, i) => (
            <View style={styles.trRow} key={it.id} wrap={false}>
              <Text style={[styles.td, styles.cSl]}>{i + 1}</Text>
              <Text style={[styles.td, styles.cDesc]}>{it.description}</Text>
              <Text style={[styles.td, styles.cUnit]}>{it.unit}</Text>
              <Text style={[styles.td, styles.cQty]}>{it.quantity ? String(it.quantity) : ''}</Text>
              <Text style={[styles.td, styles.cRate]}>{it.rate ? Number(it.rate).toFixed(2) : ''}</Text>
              <Text style={[styles.td, styles.cAmt]}>{(it.quantity && it.rate) ? calcAmount(it.quantity, it.rate).toFixed(2) : ''}</Text>
            </View>
          ))}
          {Array.from({ length: Math.max(0, 5 - bill.items.length) }).map((_, i) => (
            <View style={styles.trRow} key={`e${i}`}>
              <Text style={[styles.td, styles.cSl]}>{bill.items.length + i + 1}</Text>
              <Text style={[styles.td, styles.cDesc]}> </Text>
              <Text style={[styles.td, styles.cUnit]}> </Text>
              <Text style={[styles.td, styles.cQty]}> </Text>
              <Text style={[styles.td, styles.cRate]}> </Text>
              <Text style={[styles.td, styles.cAmt]}> </Text>
            </View>
          ))}
        </View>
        <View style={styles.totalsBox}>
          <View style={styles.totalRow}><Text style={styles.totalLabel}>TOTAL</Text><Text style={styles.totalVal}>{totals.sub.toFixed(2)}</Text></View>
          {bill.applyGst && bill.gstType === 'intra' && <>
            <View style={styles.totalRow}><Text style={styles.totalLabel}>CGST @ {bill.cgstRate}%</Text><Text style={styles.totalVal}>{totals.cgst.toFixed(2)}</Text></View>
            <View style={styles.totalRow}><Text style={styles.totalLabel}>SGST @ {bill.sgstRate}%</Text><Text style={styles.totalVal}>{totals.sgst.toFixed(2)}</Text></View>
          </>}
          {bill.applyGst && bill.gstType === 'inter' && (
            <View style={styles.totalRow}><Text style={styles.totalLabel}>IGST @ {bill.igstRate}%</Text><Text style={styles.totalVal}>{totals.igst.toFixed(2)}</Text></View>
          )}
          {Number(bill.roundOff) !== 0 && <View style={styles.totalRow}><Text style={styles.totalLabel}>Round Off</Text><Text style={styles.totalVal}>{Number(bill.roundOff).toFixed(2)}</Text></View>}
          <View style={styles.totalRowFinal}><Text style={[styles.totalLabel, { fontWeight: 700 }]}>TOTAL AMOUNT</Text><Text style={[styles.totalVal, { fontSize: 11 }]}>Rs. {totals.rounded.toFixed(2)}</Text></View>
        </View>
        <View style={styles.words}><Text><Text style={styles.wordsLabel}>Amount in Words: </Text>{numberToWordsIndian(totals.rounded)}</Text></View>
        <View style={styles.footer}>
          <View style={styles.signBox}><Text style={styles.signLine}>Engineer Signature</Text><Text style={styles.signSub}>ಎಂಜಿನಿಯರ್ ಸಹಿ</Text></View>
          <View style={styles.signBox}><Text style={styles.signLine}>For {profile.businessName}</Text><Text style={styles.signSub}>ಕಂಟ್ರಾಕ್ಟರ್ ಸಹಿ</Text></View>
        </View>
      </Page>
    </Document>
  );
}
