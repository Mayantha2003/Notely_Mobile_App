
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
} from 'react-native';

import { useTheme } from '../context/ThemeContext';

export default function SettingsScreen() {
  const { theme, isDarkMode, toggleTheme } = useTheme();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <Text style={[styles.title, { color: theme.colors.text }]}>
        Settings
      </Text>

      <View
        style={[
          styles.settingCard,
          { backgroundColor: theme.colors.surface },
        ]}
      >
        <View style={styles.settingInfo}>
          <Text style={styles.emoji}>🌙</Text>

          <View style={styles.textContainer}>
            <Text style={[styles.settingTitle, { color: theme.colors.text }]}>
              Dark Mode
            </Text>

            <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
              Change the appearance of Notely.
            </Text>
          </View>
        </View>

        <Switch
          value={isDarkMode}
          onValueChange={toggleTheme}
          trackColor={{
            false: '#C9C5D3',
            true: theme.colors.primary,
          }}
        />
      </View>

      <Text style={[styles.version, { color: theme.colors.textSecondary }]}>
        Notely Mobile App
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    paddingTop: 55,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 28,
  },
  settingCard: {
    padding: 18,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  emoji: {
    fontSize: 27,
    marginRight: 14,
  },
  textContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 5,
  },
  description: {
    fontSize: 12,
  },
  version: {
    textAlign: 'center',
    marginTop: 30,
    fontSize: 13,
  },
});
