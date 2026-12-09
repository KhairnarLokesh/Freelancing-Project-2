import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../types/navigation';
import { colors, radii, spacing } from '../../theme/tokens';
import { BerryHeaderLayout } from '../../components/BerryHeaderLayout';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useClinicalStore } from '../../store/useClinicalStore';

const CLASS_BREAKDOWN = [
  { label: '8-B', count: 40, pct: 100 },
  { label: '9-A', count: 30, pct: 75 },
  { label: '8-A', count: 20, pct: 50 },
  { label: '9-C', count: 12, pct: 30 },
] as const;

export const HealthAnalyticsScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const generateReportForStudent = useClinicalStore(
    (s) => s.generateReportForStudent,
  );

  const handleExport = () => {
    const created = generateReportForStudent(undefined);
    navigation.navigate('ReportPreview', { reportId: created.id });
  };

  return (
    <BerryHeaderLayout
      title="Health Analytics"
      subtitle="All assigned schools"
      onBack={() => navigation.goBack()}
      footer={
        <PrimaryButton
          testID="analytics-export-btn"
          label="Export school report"
          onPress={handleExport}
        />
      }
    >
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Risk distribution</Text>
        <View style={styles.distBar}>
          <View style={[styles.segLow, { flex: 62.2 }]} />
          <View style={[styles.segMed, { flex: 24.5 }]} />
          <View style={[styles.segHigh, { flex: 13.3 }]} />
        </View>
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: colors.success }]} />
            <Text style={styles.legendText}>Low 62.2%</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: colors.warning }]} />
            <Text style={styles.legendText}>Medium 24.5%</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: colors.danger }]} />
            <Text style={styles.legendText}>High 13.3%</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>By class</Text>
        {CLASS_BREAKDOWN.map((row) => (
          <View key={row.label} style={styles.classRow}>
            <Text style={styles.classLabel}>{row.label}</Text>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${row.pct}%` }]} />
            </View>
            <Text style={styles.classCount}>{row.count}</Text>
          </View>
        ))}
      </View>
    </BerryHeaderLayout>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  distBar: {
    height: 16,
    borderRadius: radii.pill,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 2,
  },
  segLow: { backgroundColor: colors.success },
  segMed: { backgroundColor: colors.warning },
  segHigh: { backgroundColor: colors.danger },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radii.pill,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  classRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  classLabel: {
    width: 34,
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  barTrack: {
    flex: 1,
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceTinted,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  classCount: {
    width: 28,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
});
