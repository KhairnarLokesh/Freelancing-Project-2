import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Clock, ShieldAlert } from 'lucide-react-native';
import type { RootStackParamList } from '../types/navigation';
import { colors, radii, spacing } from '../theme/tokens';
import { BerryHeaderLayout } from '../components/BerryHeaderLayout';
import { FormInput } from '../components/FormInput';
import { PrimaryButton } from '../components/PrimaryButton';
import { authService } from '../services/authService';
import { useAppStore } from '../store/useAppStore';

type Props = NativeStackScreenProps<RootStackParamList, 'PendingApproval'>;

export const PendingApprovalScreen: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const { uid: initialUid, email, role, offlineCreated } = route.params;
  const setAuthenticatedUser = useAppStore((s) => s.setAuthenticatedUser);
  const logoutUser = useAppStore((s) => s.logoutUser);

  const [currentUid, setCurrentUid] = useState(initialUid);
  const [needsCloudUpload, setNeedsCloudUpload] = useState(
    Boolean(offlineCreated),
  );
  const [syncPassword, setSyncPassword] = useState('');
  const [checking, setChecking] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    void authService.hasPendingOfflineRegistration().then((hasPending) => {
      if (hasPending) {
        setNeedsCloudUpload(true);
      }
    });
  }, []);

  const targetTabs =
    role === 'healthcare_worker' ? 'HealthcareTabs' : 'TeacherTabs';

  const handleUploadOfflineRegistration = async () => {
    if (!syncPassword.trim()) {
      setStatusMessage(
        'Enter the password you used during registration to upload your account to Firebase.',
      );
      return;
    }
    setChecking(true);
    setStatusMessage(null);
    const res = await authService.syncPendingOfflineRegistration(syncPassword);
    setChecking(false);

    if (!res.ok) {
      setStatusMessage(res.error);
      return;
    }

    setCurrentUid(res.profile.uid);
    setNeedsCloudUpload(res.source === 'offline_cache');
    setAuthenticatedUser({
      uid: res.profile.uid,
      identifier: res.profile.email,
      role: res.profile.role,
      status: res.profile.status,
      schoolId: res.profile.schoolId,
      schoolName: res.profile.schoolName ?? res.profile.organization ?? null,
    });
    setSyncPassword('');
    setStatusMessage(
      'Uploaded to Firebase. Your Admin can now approve your account in User Management.',
    );
  };

  const handleCheckStatus = async () => {
    setChecking(true);
    setStatusMessage(null);
    const res = await authService.refreshApprovalStatus(currentUid);
    setChecking(false);

    if (!res.ok) {
      setStatusMessage(res.error);
      return;
    }

    if (res.profile.status === 'active') {
      setAuthenticatedUser({
        uid: res.profile.uid,
        identifier: res.profile.email,
        role: res.profile.role,
        status: 'active',
        schoolId: res.profile.schoolId,
        schoolName: res.profile.schoolName ?? res.profile.organization ?? null,
      });
      navigation.reset({
        index: 0,
        routes: [{ name: targetTabs }],
      });
      return;
    }

    if (res.profile.status === 'blocked') {
      setStatusMessage('This account has been suspended by an administrator.');
      return;
    }

    setStatusMessage(
      'Still awaiting Administrator approval and school/class assignment.',
    );
  };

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
      title="Pending Admin Approval"
      subtitle={email}
      onBack={() => void handleLogout()}
      footer={
        <View style={styles.footer}>
          {needsCloudUpload ? (
            <PrimaryButton
              testID="pending-upload-reg-btn"
              label={checking ? 'Uploading...' : 'Upload registration to Firebase'}
              disabled={checking}
              onPress={() => void handleUploadOfflineRegistration()}
            />
          ) : (
            <PrimaryButton
              testID="pending-check-status-btn"
              label={checking ? 'Checking status...' : 'Refresh approval status'}
              disabled={checking}
              onPress={() => void handleCheckStatus()}
            />
          )}
          <PrimaryButton
            testID="pending-logout-btn"
            label="Logout"
            variant="outlined"
            onPress={() => void handleLogout()}
          />
        </View>
      }
    >
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Clock size={30} color={colors.warning} />
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {needsCloudUpload
              ? 'Saved Offline • Firebase Sync Pending'
              : 'Status: Pending Verification'}
          </Text>
        </View>
        <Text style={styles.heading}>
          {needsCloudUpload
            ? 'Registered offline on this device'
            : 'Administrator approval required'}
        </Text>
        <Text style={styles.body}>
          {needsCloudUpload
            ? `Your ${role === 'healthcare_worker' ? 'Healthcare Worker' : 'Teacher'} registration is saved locally in encrypted SQLite. Connect to the internet and upload it to Firebase so an Administrator can review and activate your account.`
            : `Your ${role === 'healthcare_worker' ? 'Healthcare Worker' : 'Teacher'} account has been created in Firebase with status pending. An Admin must activate your profile and assign your school/classes before cloud sync and school records unlock.`}
        </Text>
      </View>

      {needsCloudUpload ? (
        <FormInput
          testID="pending-sync-password-input"
          label="Confirm registration password to upload"
          value={syncPassword}
          onChangeText={setSyncPassword}
          placeholder="••••••••"
          secureTextEntry
          autoCapitalize="none"
        />
      ) : null}

      <View style={styles.gateNotice}>
        <ShieldAlert size={18} color={colors.primaryDark} />
        <Text style={styles.gateText}>
          Firestore Security Rules block clinical reads and sync_outbox pushes
          until an Admin sets your account status to active.
        </Text>
      </View>

      {statusMessage ? (
        <View style={styles.statusBox}>
          <Text style={styles.statusText}>{statusMessage}</Text>
        </View>
      ) : null}
    </BerryHeaderLayout>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: radii.pill,
    backgroundColor: colors.warningBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    backgroundColor: colors.warningBg,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.warning,
  },
  heading: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  gateNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm + 2,
    backgroundColor: colors.surfaceTinted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md + 2,
  },
  gateText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
  },
  statusBox: {
    backgroundColor: colors.surfaceBadge,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
    textAlign: 'center',
  },
  footer: {
    gap: spacing.sm,
  },
});
