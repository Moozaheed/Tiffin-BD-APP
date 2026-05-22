import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Colors } from '../../constants/colors';
import { Spacing } from '../../constants/spacing';
import { Typography } from '../../constants/typography';
import { changePassword } from '../../lib/api/auth';
import { useAuthStore } from '../../store/auth.store';
import { useAuth } from '../../hooks/use-auth';
import type { MainStackParamList } from '../../app/types';

type Props = NativeStackScreenProps<MainStackParamList, 'Settings'>;

const ROLE_LABELS: Record<string, string> = {
  SUPERADMIN:     'Super Admin',
  BRANCH_MANAGER: 'Branch Manager',
  BRANCH_STAFF:   'Branch Staff',
};

function SectionLabel({ children }: { children: string }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

function Avatar({ username }: { username: string }) {
  const initials = username.slice(0, 2).toUpperCase();
  return (
    <View style={styles.avatar}>
      <Text style={styles.avatarText}>{initials}</Text>
    </View>
  );
}

export function SettingsScreen({ navigation }: Props) {
  const user = useAuthStore((s) => s.user);
  const { logout } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword]         = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPw, setChangingPw]           = useState(false);
  const [pwError, setPwError]                 = useState<string | null>(null);
  const [pwSuccess, setPwSuccess]             = useState(false);
  const [loggingOut, setLoggingOut]           = useState(false);

  const handleChangePassword = async () => {
    setPwError(null);
    setPwSuccess(false);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPwError('All fields are required.');
      return;
    }
    if (newPassword.length < 8) {
      setPwError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }

    setChangingPw(true);
    try {
      await changePassword(currentPassword, newPassword);
      setPwSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number; data?: { message?: string } } };
      if (axiosErr?.response?.status === 401) {
        setPwError('Current password is incorrect.');
      } else {
        setPwError('Failed to change password. Please try again.');
      }
    } finally {
      setChangingPw(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          setLoggingOut(true);
          try {
            await logout();
            // Navigate via the root navigator — SettingsScreen lives inside
            // MainNavigator so navigation.getParent() reaches the Root stack.
            navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Auth' }] });
          } catch {
            setLoggingOut(false);
          }
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>

        {/* Profile card */}
        <View style={styles.profileCard}>
          <Avatar username={user?.username ?? '??'} />
          <View style={styles.profileInfo}>
            <Text style={styles.profileUsername}>{user?.username ?? '—'}</Text>
            <View style={styles.roleRow}>
              <View style={styles.roleBadge}>
                <Text style={styles.roleBadgeText}>
                  {ROLE_LABELS[user?.role ?? ''] ?? user?.role ?? 'Staff'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Change password */}
        <View style={styles.section}>
          <SectionLabel>Change Password</SectionLabel>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Current Password</Text>
            <TextInput
              style={styles.input}
              value={currentPassword}
              onChangeText={(t) => { setCurrentPassword(t); setPwError(null); setPwSuccess(false); }}
              secureTextEntry
              placeholder="Enter current password"
              placeholderTextColor={Colors.textDisabled}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>New Password</Text>
            <TextInput
              style={styles.input}
              value={newPassword}
              onChangeText={(t) => { setNewPassword(t); setPwError(null); setPwSuccess(false); }}
              secureTextEntry
              placeholder="At least 8 characters"
              placeholderTextColor={Colors.textDisabled}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Confirm New Password</Text>
            <TextInput
              style={styles.input}
              value={confirmPassword}
              onChangeText={(t) => { setConfirmPassword(t); setPwError(null); setPwSuccess(false); }}
              secureTextEntry
              placeholder="Repeat new password"
              placeholderTextColor={Colors.textDisabled}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {pwError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{pwError}</Text>
            </View>
          ) : null}

          {pwSuccess ? (
            <View style={styles.successBox}>
              <Text style={styles.successText}>Password changed successfully.</Text>
            </View>
          ) : null}

          <Pressable
            style={[styles.changePwButton, changingPw && styles.buttonDisabled]}
            onPress={handleChangePassword}
            disabled={changingPw}>
            {changingPw ? (
              <ActivityIndicator size="small" color={Colors.textInverse} />
            ) : (
              <Text style={styles.changePwButtonText}>Update Password</Text>
            )}
          </Pressable>
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <SectionLabel>Account</SectionLabel>
          <Pressable
            style={[styles.logoutButton, loggingOut && styles.buttonDisabled]}
            onPress={handleLogout}
            disabled={loggingOut}>
            {loggingOut ? (
              <ActivityIndicator size="small" color={Colors.statusCancelled} />
            ) : (
              <Text style={styles.logoutText}>Log Out</Text>
            )}
          </Pressable>
        </View>

        <Text style={styles.appVersion}>TiffinBD · Staff App</Text>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgSurface,
  },
  scrollContent: {
    padding: Spacing[4],
    paddingBottom: Spacing[10],
  },

  // Profile card
  profileCard: {
    backgroundColor: Colors.bgBase,
    borderRadius: 16,
    padding: Spacing[5],
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[4],
    marginBottom: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.brandPrimary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: Colors.textInverse,
    fontSize: Typography.sizeLg,
    fontWeight: Typography.weightBold,
  },
  profileInfo: {
    flex: 1,
    gap: Spacing[2],
  },
  profileUsername: {
    fontSize: Typography.sizeLg,
    fontWeight: Typography.weightBold,
    color: Colors.textPrimary,
  },
  roleRow: {
    flexDirection: 'row',
  },
  roleBadge: {
    backgroundColor: Colors.brandLight,
    paddingHorizontal: Spacing[3],
    paddingVertical: 4,
    borderRadius: 20,
  },
  roleBadgeText: {
    fontSize: Typography.sizeXs,
    fontWeight: Typography.weightSemibold,
    color: Colors.brandPrimary,
  },

  // Sections
  section: {
    backgroundColor: Colors.bgBase,
    borderRadius: 12,
    padding: Spacing[4],
    marginBottom: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.borderDefault,
  },
  sectionLabel: {
    fontSize: Typography.sizeXs,
    fontWeight: Typography.weightSemibold,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: Spacing[4],
  },

  // Form fields
  field: {
    marginBottom: Spacing[3],
  },
  fieldLabel: {
    fontSize: Typography.sizeSm,
    fontWeight: Typography.weightMedium,
    color: Colors.textPrimary,
    marginBottom: Spacing[1],
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    borderRadius: 8,
    paddingHorizontal: Spacing[3],
    paddingVertical: Platform.OS === 'ios' ? Spacing[3] : Spacing[2],
    fontSize: Typography.sizeMd,
    color: Colors.textPrimary,
    backgroundColor: Colors.bgSurface,
  },

  // Feedback
  errorBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 8,
    padding: Spacing[3],
    marginBottom: Spacing[3],
  },
  errorText: {
    fontSize: Typography.sizeSm,
    color: Colors.statusCancelled,
  },
  successBox: {
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: 8,
    padding: Spacing[3],
    marginBottom: Spacing[3],
  },
  successText: {
    fontSize: Typography.sizeSm,
    color: '#15803d',
  },

  // Buttons
  changePwButton: {
    backgroundColor: Colors.brandPrimary,
    borderRadius: 10,
    paddingVertical: Spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing[1],
  },
  changePwButtonText: {
    color: Colors.textInverse,
    fontSize: Typography.sizeMd,
    fontWeight: Typography.weightSemibold,
  },
  logoutButton: {
    borderWidth: 1.5,
    borderColor: Colors.statusCancelled,
    borderRadius: 10,
    paddingVertical: Spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    fontSize: Typography.sizeMd,
    fontWeight: Typography.weightSemibold,
    color: Colors.statusCancelled,
  },
  buttonDisabled: {
    opacity: 0.6,
  },

  appVersion: {
    textAlign: 'center',
    fontSize: Typography.sizeXs,
    color: Colors.textDisabled,
    marginTop: Spacing[2],
  },
});
