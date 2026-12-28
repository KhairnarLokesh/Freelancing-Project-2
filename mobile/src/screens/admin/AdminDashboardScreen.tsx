import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  FileText,
  RefreshCw,
  School,
  Settings,
  Shield,
  Users,
} from 'lucide-react-native';
import type { RootStackParamList } from '../../types/navigation';
import { colors, radii, spacing } from '../../theme/tokens';
import { useResponsiveLayout } from '../../theme/responsive';
import { OfflineTopBar } from '../../components/OfflineTopBar';
import { StatTile } from '../../components/StatTile';
import { useAppStore } from '../../store/useAppStore';
import { useClinicalStore } from '../../store/useClinicalStore';

export const AdminDashboardScreen: React.FC = () => {
  const layout = useResponsiveLayout();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const activeUser = useAppStore((s) => s.activeUser);
  const managedUsers = useClinicalStore((s) => s.managedUsers);
  const students = useClinicalStore((s) => s.students);
  const syncManagedUsersFromCloud = useClinicalStore(
    (s) => s.syncManagedUsersFromCloud,
  );

  useEffect(() => {
    if (activeUser?.role === 'admin' && activeUser.status === 'active') {
      void syncManagedUsersFromCloud();
    }
  }, [activeUser?.role, activeUser?.status, syncManagedUsersFromCloud]);

  const teachersCount = managedUsers.filter(
    (u) => u.role === 'Teacher',
  ).length;
  const hcwCount = managedUsers.filter(
    (u) => u.role === 'Healthcare Worker',
  ).length;
  const schoolsCount = new Set(
    students.map((s) => s.school).filter(Boolean),
  ).size;
  const pendingApprovals = managedUsers.filter(
    (u) => u.status === 'Pending',
  ).length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View
        style={[
          styles.berryHeader,
          {
            paddingHorizontal: layout.horizontalPadding,
            paddingBottom: layout.headerPaddingBottom,
          },
        ]}
      >
        <OfflineTopBar variant="berry" />
        <Text style={styles.title} numberOfLines={1}>
          Admin Dashboard
        </Text>
        <Text style={styles.subtitle} numberOfLines={1} ellipsizeMode="tail">
          {activeUser?.identifier ?? 'System overview'}
        </Text>
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: layout.horizontalPadding },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.kpiRow}>
          <StatTile value={teachersCount} label="Teachers" />
          <StatTile value={hcwCount} label="Health workers" tone="berry" />
        </View>

        <View style={styles.kpiRow}>
          <StatTile value={schoolsCount} label="Schools" />
          <StatTile
            value={pendingApprovals}
            label="Pending approvals"
            tone="medium"
            onPress={() => navigation.navigate('UserManagement')}
          />
        </View>

        <Text style={styles.sectionTitle}>Modules</Text>
        <View style={styles.modulesRows}>
          <View style={styles.modulesRow}>
            <Pressable
              testID="admin-module-users"
              style={styles.moduleCard}
              onPress={() => navigation.navigate('UserManagement')}
            >
              <Users size={20} color={colors.primary} />
              <Text style={styles.moduleLabel} numberOfLines={1}>
                User management
              </Text>
            </Pressable>

            <Pressable
              style={styles.moduleCard}
              onPress={() => navigation.navigate('ManageStudents')}
            >
              <School size={20} color={colors.primary} />
              <Text style={styles.moduleLabel} numberOfLines={1}>
                Schools & classes
              </Text>
            </Pressable>
          </View>

          <View style={styles.modulesRow}>
            <Pressable
              style={styles.moduleCard}
              onPress={() => navigation.navigate('UserManagement')}
            >
              <Shield size={20} color={colors.primary} />
              <Text style={styles.moduleLabel} numberOfLines={1}>
                Permissions
              </Text>
            </Pressable>

            <Pressable
              style={styles.moduleCard}
              onPress={() => navigation.navigate('HealthReports')}
            >
              <FileText size={20} color={colors.primary} />
              <Text style={styles.moduleLabel} numberOfLines={1}>
                Reports
              </Text>
            </Pressable>
          </View>

          <View style={styles.modulesRow}>
            <Pressable
              style={styles.moduleCard}
              onPress={() => navigation.navigate('SettingsScreen')}
            >
              <Settings size={20} color={colors.primary} />
              <Text style={styles.moduleLabel} numberOfLines={1}>
                App settings
              </Text>
            </Pressable>

            <Pressable
              style={styles.moduleCard}
              onPress={() => navigation.navigate('SynchronizationStatus')}
            >
              <RefreshCw size={20} color={colors.primary} />
              <Text style={styles.moduleLabel} numberOfLines={1}>
                Sync monitor
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  berryHeader: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: radii.xl + 4,
    borderBottomRightRadius: radii.xl + 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textOnPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textOnPrimaryMuted,
    marginTop: 2,
  },
  body: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.xl,
    gap: spacing.lg,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  modulesRows: {
    gap: spacing.sm + 2,
  },
  modulesRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  moduleCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  moduleLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
});
