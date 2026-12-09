import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../types/navigation';
import { colors, radii, spacing } from '../../theme/tokens';
import { BerryHeaderLayout } from '../../components/BerryHeaderLayout';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useClinicalStore } from '../../store/useClinicalStore';

export const HealthAnalyticsScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const students = useClinicalStore((s) => s.students);
  const generateReportForStudent = useClinicalStore(
    (s) => s.generateReportForStudent,
  );

  const { lowPct, medPct, highPct, classRows } = useMemo(() => {
    const total = students.length;
    if (total === 0) {
      return { lowPct: 0, medPct: 0, highPct: 0, classRows: [] };
    }
    const low = students.filter((s) => s.riskLevel === 'Low').length;
    const med = students.filter((s) => s.riskLevel === 'Medium').length;
    const high = students.filter((s) => s.riskLevel === 'High').length;

    const classMap = new Map<string, number>();
    for (const st of students) {
      const key = st.classSection || 'Unassigned';
      classMap.set(key, (classMap.get(key) ?? 0) + 1);
    }
    const maxCount = Math.max(1, ...classMap.values());
    const rows = Array.from(classMap.entries()).map(([label, count]) => ({
      label,
      count,
      pct: Math.round((count / maxCount) * 100),
    }));

    return {
      lowPct: Math.round((low / total) * 1000) / 10,
      medPct: Math.round((med / total) * 1000) / 10,
      highPct: Math.round((high / total) * 1000) / 10,
      classRows: rows,
    };
  }, [students]);

  const handleExport = () => {
    const created = generateReportForStudent(undefined);
    navigation.navigate('ReportPreview', { reportId: created.id });
  };

  return (
    <BerryHeaderLayout
      title="Health Analytics"
      subtitle={`${students.length} screened records`}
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
          <View style={[styles.segLow, { flex: Math.max(lowPct, 0.01) }]} />
          <View style={[styles.segMed, { flex: Math.max(medPct, 0.01) }]} />
          <View style={[styles.segHigh, { flex: Math.max(highPct, 0.01) }]} />
        </View>
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: colors.success }]} />
            <Text style={styles.legendText}>Low {lowPct}%</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: colors.warning }]} />
            <Text style={styles.legendText}>Medium {medPct}%</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: colors.danger }]} />
            <Text style={styles.legendText}>High {highPct}%</Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>By class</Text>
        {classRows.length === 0 ? (
          <Text style={styles.emptyText}>
            No screened students synced yet.
          </Text>
        ) : (
          classRows.map((row) => (
            <View key={row.label} style={styles.classRow}>
              <Text style={styles.classLabel}>{row.label}</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${row.pct}%` }]} />
              </View>
              <Text style={styles.classCount}>{row.count}</Text>
            </View>
          ))
        )}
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
  emptyText: {
    fontSize: 13,
    color: colors.textSecondary,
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
    width: 52,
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
