import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../context/ThemeContext';

type StatusMessageProps = {
  message: string | null;
  tone?: 'error' | 'success';
};

export default function StatusMessage({
  message,
  tone = 'error',
}: StatusMessageProps) {
  const { theme } = useTheme();

  if (!message) {
    return null;
  }

  const color = tone === 'error' ? theme.colors.danger : theme.colors.success;

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.container,
        { backgroundColor: `${color}14`, borderColor: `${color}45` },
      ]}
    >
      <Ionicons
        name={tone === 'error' ? 'alert-circle-outline' : 'checkmark-circle-outline'}
        size={18}
        color={color}
      />
      <Text style={[styles.message, { color }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  message: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
});
