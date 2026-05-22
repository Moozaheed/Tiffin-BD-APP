import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Image,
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
import { changePassword } from '../../lib/api/auth';
import type { RootStackParamList } from '../../app/types';
import { Colors } from '../../constants/colors';
import { Spacing } from '../../constants/spacing';
import { Typography } from '../../constants/typography';

type Props = NativeStackScreenProps<RootStackParamList, 'ForceChangePassword'>;

export function ForceChangePasswordScreen({ navigation }: Props) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword]         = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading]                 = useState(false);
  const [error, setError]                     = useState<string | null>(null);

  // Block Android hardware back so the user cannot bypass this screen.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  const clearError = () => setError(null);

  const handleSubmit = async () => {
    setError(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('All fields are required.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }
    if (currentPassword === newPassword) {
      setError('New password must differ from your current password.');
      return;
    }

    setLoading(true);
    try {
      await changePassword(currentPassword, newPassword);
      navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number; data?: { message?: string | string[] } } };
      const status = axiosErr?.response?.status;
      const rawMsg = axiosErr?.response?.data?.message;
      const msg = Array.isArray(rawMsg) ? rawMsg[0] : rawMsg;
      if (status === 400 || status === 401) {
        setError(typeof msg === 'string' ? msg : 'Current password is incorrect.');
      } else {
        setError('Failed to change password. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>

        <View style={styles.header}>
          <Image
            source={require('../../../assets/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Set a New Password</Text>
          <Text style={styles.subtitle}>
            For security, you must set a new password before you can access the app.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Current Password</Text>
            <TextInput
              style={styles.input}
              value={currentPassword}
              onChangeText={(t) => { setCurrentPassword(t); clearError(); }}
              secureTextEntry
              placeholder="Enter your current password"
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
              onChangeText={(t) => { setNewPassword(t); clearError(); }}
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
              onChangeText={(t) => { setConfirmPassword(t); clearError(); }}
              secureTextEntry
              placeholder="Repeat new password"
              placeholderTextColor={Colors.textDisabled}
              autoCapitalize="none"
              autoCorrect={false}
              onSubmitEditing={handleSubmit}
              returnKeyType="done"
            />
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSubmit}
            disabled={loading}>
            {loading ? (
              <ActivityIndicator size="small" color={Colors.textInverse} />
            ) : (
              <Text style={styles.buttonText}>Set Password & Continue</Text>
            )}
          </Pressable>
        </View>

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
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing[5],
    paddingBottom: Spacing[10],
  },

  header: {
    alignItems: 'center',
    marginBottom: Spacing[6],
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 16,
    marginBottom: Spacing[4],
  },
  title: {
    fontSize: Typography.sizeXl,
    fontWeight: Typography.weightBold,
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: Spacing[2],
  },
  subtitle: {
    fontSize: Typography.sizeSm,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: Spacing[2],
  },

  card: {
    backgroundColor: Colors.bgBase,
    borderRadius: 16,
    padding: Spacing[5],
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
  },

  field: {
    marginBottom: Spacing[4],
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

  button: {
    backgroundColor: Colors.brandPrimary,
    borderRadius: 10,
    paddingVertical: Spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing[1],
  },
  buttonText: {
    color: Colors.textInverse,
    fontSize: Typography.sizeMd,
    fontWeight: Typography.weightSemibold,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
