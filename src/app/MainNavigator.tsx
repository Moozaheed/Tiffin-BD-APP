import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { IncomingOrderAlert } from '../components/IncomingOrderModal';
import { useOrdersSocket } from '../lib/socket/use-orders-socket';
import { DashboardScreen } from '../screens/DashboardScreen/DashboardScreen';
import { SettingsScreen } from '../screens/SettingsScreen/SettingsScreen';
import { OrderQueueScreen } from '../screens/OrderQueueScreen/OrderQueueScreen';
import { OrderDetailScreen } from '../screens/OrderDetailScreen/OrderDetailScreen';
import { RecentOrdersScreen } from '../screens/RecentOrdersScreen/RecentOrdersScreen';
import { Colors } from '../constants/colors';
import { Typography } from '../constants/typography';
import { Spacing } from '../constants/spacing';
import type { MainStackParamList } from './types';

const Stack = createNativeStackNavigator<MainStackParamList>();

function DashboardTitle() {
  return (
    <View style={styles.titleContainer}>
      <Image
        source={require('../../assets/logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />
      <Text style={styles.titleText}>TiffinBD Live Order</Text>
    </View>
  );
}

function SettingsButton({
  navigation,
}: {
  navigation: NativeStackNavigationProp<MainStackParamList, 'Dashboard'>;
}) {
  return (
    <Pressable
      style={styles.settingsBtn}
      onPress={() => navigation.navigate('Settings')}
      hitSlop={10}>
      <Text style={styles.settingsIcon}>⚙</Text>
    </Pressable>
  );
}

export function MainNavigator() {
  // Socket lives here so it persists across all screens and drives the alert modal
  useOrdersSocket();

  return (
    <>
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: Colors.brandPrimary },
        headerTintColor: Colors.textInverse,
        headerTitleStyle: { fontWeight: Typography.weightSemibold },
      }}>

      <Stack.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={({ navigation }) => ({
          headerTitle: () => <DashboardTitle />,
          headerTitleAlign: 'left',
          headerRight: () => (
            <SettingsButton
              navigation={
                navigation as NativeStackNavigationProp<MainStackParamList, 'Dashboard'>
              }
            />
          ),
        })}
      />

      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: 'Settings' }}
      />

      <Stack.Screen
        name="OrderQueue"
        component={OrderQueueScreen}
        options={{ title: 'Order Queue' }}
      />

      <Stack.Screen
        name="OrderDetail"
        component={OrderDetailScreen}
        options={{ title: 'Order Detail' }}
      />

      <Stack.Screen
        name="RecentOrders"
        component={RecentOrdersScreen}
        options={{ title: 'Recent Orders' }}
      />
    </Stack.Navigator>
    <IncomingOrderAlert />
    </>
  );
}

const styles = StyleSheet.create({
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing[2],
  },
  logo: {
    width: 36,
    height: 36,
    borderRadius: 4,
  },
  titleText: {
    color: Colors.textInverse,
    fontSize: Typography.sizeMd,
    fontWeight: Typography.weightBold,
    letterSpacing: 0.2,
  },
  settingsBtn: {
    padding: Spacing[2],
    marginRight: -Spacing[1],
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingsIcon: {
    fontSize: 22,
    color: Colors.textInverse,
  },
});
