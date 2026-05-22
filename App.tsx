import React from 'react';
import { View, Platform, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/app/index';
import { Colors } from './src/constants/colors';

export default function App() {
  return (
    <SafeAreaProvider style={styles.safeArea}>
      <View style={styles.root}>
        <AppNavigator />
      </View>
    </SafeAreaProvider>
  );
}


const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    // On web, SafeAreaProvider needs an explicit height to propagate flex to children
    ...(Platform.OS === 'web' ? { minHeight: '100vh' as unknown as number } : {}),
  },
  root: {
    flex: 1,
    backgroundColor: Colors.bgBase,
  },
});
