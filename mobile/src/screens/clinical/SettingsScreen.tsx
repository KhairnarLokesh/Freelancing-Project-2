import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChevronRight } from 'lucide-react-native';
import type { RootStackParamList } from '../../types/navigation';
import { colors, radii, spacing } from '../../theme/tokens';
import { BerryHeaderLayout } from '../../components/BerryHeaderLayout';
import { PrimaryButton } from '../../components/PrimaryButton';
import { authService } from '../../services/authService';
import { useAppStore } from '../../store/useAppStore';

export const SettingsScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const language = useAppStore((s) => s.language);
  const activeUser = useAppStore((s) => s.activeUser);
  const logoutUser = useAppStore((s) => s.logoutUser);
  const [infoToast, setInfoToast] = useState<string | null>(null);

  const langDisplay =
    language === 'hi' ? 'हिन्दी' : language === 'mr' ? 'मराठी' : 'English';

  const handleLogout = async () => {
    await authService.logout();
    logoutUser();
    navigation.reset({
      index: 0,
      routes: [{ name: 'Welcome' }],
    });
  };

  return (
    <BerryHeaderLayout
      title="Settings"
      subtitle={activeUser?.identifier ?? 'Sakhi Care Account'}
      onBack={() => navigation.goBack()}
      footer={
        <PrimaryButton
          testID="settings-logout-btn"
          label="Logout"
          variant="outlined"
          onPress={() => void handleLogout()}
        />
      }
    >
      <View style={styles.groupCard}>
        <Pressable
          style={styles.row}
          onPress={() => navigation.navigate('LanguageSelection')}
        >
          <Text style={styles.rowLabel}>Language</Text>
          <View style={styles.rowRight}>
            <Text style={styles.rowValue}>{langDisplay}</Text>
            <ChevronRight size={18} color={colors.textSecondary} />
          </View>
        </Pressable>

        <Pressable
          style={styles.row}
          onPress={() =>
            setInfoToast(
              `Profile: ${activeUser?.identifier ?? 'Not signed in'}`,
            )
          }
        >
          <Text style={styles.rowLabel}>Profile</Text>
          <View style={styles.rowRight}>
            <Text style={styles.rowValue}>
              {activeUser?.identifier ?? 'Not signed in'}
            </Text>
            <ChevronRight size={18} color={colors.textSecondary} />
          </View>
        </Pressable>

        <Pressable
          style={styles.row}
          onPress={() =>
            setInfoToast(
              `Assigned school: ${activeUser?.schoolId ?? 'Not assigned'}`,
            )
          }
        >
          <Text style={styles.rowLabel}>Assigned school</Text>
          <View style={styles.rowRight}>
            <Text style={styles.rowValue}>
              {activeUser?.schoolId ?? 'Not assigned'}
            </Text>
            <ChevronRight size={18} color={colors.textSecondary} />
          </View>
        </Pressable>

        <Pressable
          style={styles.row}
          onPress={() => navigation.navigate('SynchronizationStatus')}
        >
          <Text style={styles.rowLabel}>Synchronization</Text>
          <View style={styles.rowRight}>
            <Text style={styles.rowValue}>Auto when online</Text>
            <ChevronRight size={18} color={colors.textSecondary} />
          </View>
        </Pressable>

        <Pressable
          style={styles.row}
          onPress={() =>
            setInfoToast('Offline PIN & password management active locally.')
          }
        >
          <Text style={styles.rowLabel}>Security</Text>
          <View style={styles.rowRight}>
            <Text style={styles.rowValue}>Change password</Text>
            <ChevronRight size={18} color={colors.textSecondary} />
          </View>
        </Pressable>

        <Pressable
          style={[styles.row, styles.rowLast]}
          onPress={() => setInfoToast('Sakhi Care Version 1.0')}
        >
          <Text style={styles.rowLabel}>About Sakhi Care</Text>
          <View style={styles.rowRight}>
            <Text style={styles.rowValue}>Version 1.0</Text>
            <ChevronRight size={18} color={colors.textSecondary} />
          </View>
        </Pressable>
      </View>

      {infoToast ? (
        <View style={styles.toastBox}>
          <Text style={styles.toastText}>{infoToast}</Text>
        </View>
      ) : null}
    </BerryHeaderLayout>
  );
};

const styles = StyleSheet.create({
  groupCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceBlush,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rowValue: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  toastBox: {
    backgroundColor: colors.surfaceTinted,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  toastText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryDark,
    textAlign: 'center',
  },
});
