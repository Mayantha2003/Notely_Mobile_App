import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';

import { useTheme } from '../context/ThemeContext';
import AppButton from '../components/AppButton';

export default function HomeScreen() {
  const { theme, isDarkMode, toggleTheme } = useTheme();

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: theme.colors.textSecondary }]}>
            Welcome to
          </Text>

          <Text style={[styles.title, { color: theme.colors.text }]}>
            Notely.
          </Text>
        </View>

        <Text style={styles.emoji}>📝</Text>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface },
        ]}
      >
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          Your thoughts, organized.
        </Text>

        <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
          Capture your ideas, organize your notes, and keep everything in one place.
        </Text>

        <Text style={styles.noteEmoji}>💡</Text>
      </View>

      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        Quick Overview
      </Text>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface },
        ]}
      >
        <Text style={[styles.statNumber, { color: theme.colors.primary }]}>
          0
        </Text>

        <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
          Notes created
        </Text>
      </View>

      <View style={styles.themeSection}>
        <Text style={[styles.themeText, { color: theme.colors.text }]}>
          Current theme: {isDarkMode ? 'Dark Mode' : 'Light Mode'}
        </Text>

        <AppButton
          title="Toggle Theme"
          onPress={toggleTheme}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 45,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  greeting: {
    fontSize: 16,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
  },
  emoji: {
    fontSize: 42,
  },
  card: {
    padding: 22,
    borderRadius: 20,
    marginBottom: 22,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
  },
  noteEmoji: {
    fontSize: 32,
    marginTop: 18,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 14,
  },
  statNumber: {
    fontSize: 32,
    fontWeight: '800',
  },
  themeSection: {
    gap: 14,
    marginTop: 10,
    marginBottom: 30,
  },
  themeText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
