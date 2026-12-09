import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '../context/ThemeContext';

export default function AuthLoadingScreen() {
  const { theme } = useTheme();

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <View style={styles.content}>
        <View style={[styles.brandMark, { backgroundColor: theme.colors.primaryStrong }]}>
          <Ionicons name="document-text" size={21} color="#FFFFFF" />
        </View>
        <Text style={[styles.brand, { color: theme.colors.text }]}>Notely</Text>
        <ActivityIndicator
          color={theme.colors.primary}
          size="small"
          style={styles.indicator}
        />
        <Text style={[styles.message, { color: theme.colors.textSecondary }]}>
          Getting your space ready…
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMark: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    fontSize: 21,
    fontWeight: '800',
    marginTop: 11,
  },
  indicator: {
    marginTop: 32,
  },
  message: {
    fontSize: 13,
    marginTop: 12,
  },
});
