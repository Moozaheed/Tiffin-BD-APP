import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import { AuthNavigator } from './AuthNavigator';
import { MainNavigator } from './MainNavigator';
import { ForceChangePasswordScreen } from '../screens/ForceChangePasswordScreen/ForceChangePasswordScreen';
import { useAuth } from '../hooks/use-auth';
import { setUnauthenticatedHandler } from '../lib/api/client';
import { Colors } from '../constants/colors';
import type { RootStackParamList } from './types';

const Root = createNativeStackNavigator<RootStackParamList>();

function AppNavigator() {
  const { bootstrap } = useAuth();
  const [booting, setBooting] = useState(true);
  const [initialRoute, setInitialRoute] =
    useState<keyof RootStackParamList>('Auth');
  const navigationRef = useRef<NavigationContainerRef<RootStackParamList>>(null);

  useEffect(() => {
    // Register FCM notification channel on Android
    messaging().requestPermission().catch(() => {});

    // Wire the Axios 401 handler to navigate back to Auth
    setUnauthenticatedHandler(() => {
      navigationRef.current?.reset({ index: 0, routes: [{ name: 'Auth' }] });
    });

    bootstrap().then((result) => {
      console.log('Auth bootstrap result:', result);
      if (result === 'authenticated') {
        setInitialRoute('Main');
      } else if (result === 'must_change_password') {
        setInitialRoute('ForceChangePassword');
      } else {
        setInitialRoute('Auth');
      }
      setBooting(false);
    }).catch(err => {
      console.error('Auth bootstrap failed:', err);
      setInitialRoute('Auth');
      setBooting(false);
    });
  }, [bootstrap]);

  if (booting) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={Colors.brandPrimary} />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <Root.Navigator
        initialRouteName={initialRoute}
        screenOptions={{ headerShown: false }}>
        <Root.Screen name="Auth" component={AuthNavigator} />
        <Root.Screen name="Main" component={MainNavigator} />
        <Root.Screen
          name="ForceChangePassword"
          component={ForceChangePasswordScreen}
          options={{ headerShown: false, gestureEnabled: false }}
        />
      </Root.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: Colors.bgBase,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default AppNavigator;
