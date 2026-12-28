import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { CheckCircle2, Clock } from 'lucide-react-native';
import { colors, radii, spacing } from '../../theme/tokens';
import { BerryHeaderLayout } from '../../components/BerryHeaderLayout';
import { StatTile } from '../../components/StatTile';
import { PrimaryButton } from '../../components/PrimaryButton';
import { syncService } from '../../services/syncService';
import { useClinicalStore } from '../../store/useClinicalStore';

export const SynchronizationStatusScreen: React.FC = () => {
  const navigation = useNavigation();
  const pendingSyncItems = useClinicalStore((s) => s.pendingSyncItems);
  const syncedCount = useClinicalStore((s) => s.syncedCount);
  const lastSyncLabel = useClinicalStore((s) => s.lastSyncLabel);
  const hydrateFromDb = useClinicalStore((s) => s.hydrateFromDb);

  const [syncing, setSyncing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleSyncNow = async () => {
    setSyncing(true);
    setStatusMessage(null);
    const result = await syncService.syncOutboxWithFirestore();
    await hydrateFromDb();
    setSyncing(false);
    setStatusMessage(result.message);
  };

  return (
    <BerryHeaderLayout
      title="Synchronization"
      subtitle={`Offline first • Last sync: ${lastSyncLabel}`}
      onBack={() => navigation.goBack()}
      footer={
        <PrimaryButton
          testID="sync-now-btn"
          label={syncing ? 'Syncing...' : 'Sync now'}
          disabled={syncing}
          onPress={() => void handleSyncNow()}
        />
      }
    >
      {statusMessage ? (
        <View style={styles.statusBanner}>
          <Text testID="sync-status-message" style={styles.statusBannerText}>
            {statusMessage}
          </Text>
        </View>
      ) : null}

      <View style={styles.statsRow}>
        <StatTile
          value={pendingSyncItems.length}
          label="Waiting to sync"
          tone={pendingSyncItems.length > 0 ? 'medium' : 'low'}
        />
        <StatTile value={syncedCount} label="Synced records" tone="low" />
      </View>

      <Text style={styles.sectionTitle}>Pending items</Text>

      {pendingSyncItems.length === 0 ? (
        <View style={styles.syncedCard}>
          <CheckCircle2 size={22} color={colors.success} />
          <Text style={styles.syncedText}>
            All local records are up to date.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {pendingSyncItems.map((item) => (
            <View key={item.id} style={styles.pendingRow}>
              <Clock size={16} color={colors.warning} />
              <Text style={styles.pendingLabel}>{item.label}</Text>
              <Text style={styles.waitingBadge}>{item.status}</Text>
            </View>
          ))}
        </View>
      )}
    </BerryHeaderLayout>
  );
};

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.surfaceTinted,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    alignItems: 'center',
  },
  bannerText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  statusBanner: {
    backgroundColor: colors.surfaceBadge,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: spacing.md,
  },
  statusBannerText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryDark,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  list: {
    gap: spacing.sm,
  },
  pendingRow: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  pendingLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  waitingBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.warning,
    backgroundColor: colors.warningBg,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  syncedCard: {
    backgroundColor: colors.successBg,
    borderRadius: radii.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  syncedText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.success,
  },
  footer: {
    gap: spacing.sm,
  },
  connectHint: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.textSecondary,
  },
});
