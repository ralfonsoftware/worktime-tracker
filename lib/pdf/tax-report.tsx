import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: 'Helvetica', fontSize: 11 },
  title: { fontSize: 18, fontWeight: 'bold', marginBottom: 4 },
  subtitle: { fontSize: 11, color: '#666', marginBottom: 20 },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 13, fontWeight: 'bold', marginBottom: 8, borderBottomWidth: 1, borderColor: '#ddd', paddingBottom: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  label: { color: '#444' },
  value: { fontFamily: 'Helvetica-Bold' },
  highlight: { backgroundColor: '#f0fdf4', padding: 6, borderRadius: 4, marginTop: 4 },
  highlightText: { color: '#166534', fontFamily: 'Helvetica-Bold' },
})

interface Props {
  year: number
  officeDays: number
  homeOfficeDays: number
  sickDays: number
  vacationDays: number
  totalWorkingDays: number
  entfernungspauschale: number
  actualCosts: number
  recommendActualCosts: boolean
  homeOfficePauschale: number
  oneWayDistanceKm: number
  officeLocation: string
}

const fmt = (n: number) => `${n.toLocaleString('de-DE', { minimumFractionDigits: 2 })} €`

export function TaxReportPDF(props: Props) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Arbeitszeitnachweis {props.year}</Text>
        <Text style={styles.subtitle}>Erstellt mit Arbeitszeittracker · Anlage N Vorbereitung</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Jahresübersicht</Text>
          <View style={styles.row}><Text style={styles.label}>Arbeitstage gesamt</Text><Text style={styles.value}>{props.totalWorkingDays}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Bürotage</Text><Text style={styles.value}>{props.officeDays}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Homeoffice-Tage</Text><Text style={styles.value}>{props.homeOfficeDays}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Urlaubstage</Text><Text style={styles.value}>{props.vacationDays}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Kranktage</Text><Text style={styles.value}>{props.sickDays}</Text></View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Werbungskosten Wege — {props.officeLocation}</Text>
          <View style={styles.row}><Text style={styles.label}>Entfernungspauschale ({props.officeDays} Tage × {props.oneWayDistanceKm} km)</Text><Text style={styles.value}>{fmt(props.entfernungspauschale)}</Text></View>
          <View style={styles.row}><Text style={styles.label}>Tatsächliche Kosten</Text><Text style={styles.value}>{fmt(props.actualCosts)}</Text></View>
          {props.recommendActualCosts && (
            <View style={styles.highlight}>
              <Text style={styles.highlightText}>→ Empfehlung: Tatsächliche Kosten eintragen (höher)</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Homeoffice-Pauschale</Text>
          <View style={styles.row}>
            <Text style={styles.label}>{Math.min(props.homeOfficeDays, 210)} Tage × 6 €</Text>
            <Text style={styles.value}>{fmt(props.homeOfficePauschale)}</Text>
          </View>
        </View>
      </Page>
    </Document>
  )
}
