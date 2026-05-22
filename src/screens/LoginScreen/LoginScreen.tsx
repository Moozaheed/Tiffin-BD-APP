import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../../hooks/use-auth';
import { Colors } from '../../constants/colors';
import { styles } from './LoginScreen.styles';
import type { RootStackParamList } from '../../app/types';

type LoginNavProp = NativeStackNavigationProp<RootStackParamList>;

const logo = require('../../../assets/logo.png');

export function LoginScreen() {
  const navigation = useNavigation<LoginNavProp>();
  const { login, isLoading, error } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [usernameFocused, setUsernameFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  const handleSubmit = async () => {
    if (!username.trim() || !password.trim()) return;
    const result = await login(username.trim(), password);
    if (result === 'authenticated') {
      navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
    } else if (result === 'must_change_password') {
      navigation.reset({ index: 0, routes: [{ name: 'ForceChangePassword' }] });
    }
  };

  const isSubmitDisabled = isLoading || !username.trim() || !password.trim();

  const content = (
    <ScrollView
      contentContainerStyle={[
        styles.scroll,
        Platform.OS === 'web' && ({ minHeight: '100vh' } as object),
      ]}
      keyboardShouldPersistTaps="handled">
      <View style={styles.inner}>
        <View style={styles.card}>
          <View style={styles.logoContainer}>
            <Image source={logo} style={styles.logo} resizeMode="contain" />
          </View>

          <Text style={styles.heading}>Welcome back</Text>
          <Text style={styles.subheading}>Sign in to your branch dashboard</Text>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Username</Text>
            <View style={[styles.inputWrapper, usernameFocused && styles.inputWrapperFocused]}>
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                onFocus={() => setUsernameFocused(true)}
                onBlur={() => setUsernameFocused(false)}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                editable={!isLoading}
                placeholder="Enter your username"
                placeholderTextColor={Colors.textDisabled}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Password</Text>
            <View style={[styles.inputWrapper, passwordFocused && styles.inputWrapperFocused]}>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
                secureTextEntry
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                editable={!isLoading}
                placeholder="Enter your password"
                placeholderTextColor={Colors.textDisabled}
              />
            </View>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.submitButton, isSubmitDisabled && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={isSubmitDisabled}
            activeOpacity={0.85}>
            {isLoading ? (
              <ActivityIndicator color={Colors.textInverse} />
            ) : (
              <Text style={styles.submitButtonText}>Sign in</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );

  if (Platform.OS === 'web') {
    return <View style={styles.outer}>{content}</View>;
  }

  return (
    <KeyboardAvoidingView
      style={styles.outer}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      {content}
    </KeyboardAvoidingView>
  );
}
