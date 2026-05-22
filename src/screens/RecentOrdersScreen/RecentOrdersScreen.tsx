import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';

export function RecentOrdersScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.placeholder}>Recent Orders — Coming Soon</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bgBase, justifyContent: 'center', alignItems: 'center' },
  placeholder: { fontSize: Typography.sizeMd, color: Colors.textSecondary },
});
