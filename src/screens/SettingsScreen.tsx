import React from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '../context/ThemeContext';

export default function SettingsScreen() {
  const { theme, isDarkMode, toggleTheme } = useTheme();

  const showPlaceholder = (title: string) => {
    Alert.alert(title, 'This setting will be available in a future update.');
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.eyebrow, { color: theme.colors.primary }]}>
          MAKE IT YOURS
        </Text>
        <Text style={[styles.title, { color: theme.colors.text }]}>Settings</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          A few details to make Notely feel like yours.
        </Text>

        <Text style={[styles.groupTitle, { color: theme.colors.textSecondary }]}>
          APPEARANCE
        </Text>
        <View
          style={[
            styles.settingsCard,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}
        >
          <View style={styles.settingRow}>
            <View style={[styles.settingIcon, { backgroundColor: theme.colors.accentSoft }]}>
              <Ionicons
                name={isDarkMode ? 'moon' : 'sunny-outline'}
                size={19}
                color={theme.colors.primary}
              />
            </View>
            <View style={styles.settingCopy}>
              <Text style={[styles.settingTitle, { color: theme.colors.text }]}>
                Dark mode
              </Text>
              <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
                Easier on the eyes in low light
              </Text>
            </View>
            <Switch
              accessibilityLabel="Dark mode"
              value={isDarkMode}
              onValueChange={toggleTheme}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              thumbColor={theme.colors.white}
            />
          </View>
        </View>

        <Text style={[styles.groupTitle, styles.otherGroup, { color: theme.colors.textSecondary }]}>
          PREFERENCES
        </Text>
        <View
          style={[
            styles.settingsCard,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}
        >
          <SettingRow
            icon="notifications-outline"
            title="Notifications"
            description="Manage reminders and updates"
            onPress={() => showPlaceholder('Notifications')}
            theme={theme}
          />
          <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
          <SettingRow
            icon="color-palette-outline"
            title="App appearance"
            description="Theme and display preferences"
            onPress={() => showPlaceholder('App appearance')}
            theme={theme}
          />
        </View>

        <Text style={[styles.groupTitle, styles.otherGroup, { color: theme.colors.textSecondary }]}>
          ABOUT
        </Text>
        <View
          style={[
            styles.settingsCard,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
          ]}
        >
          <SettingRow
            icon="information-circle-outline"
            title="About Notely"
            description="A calmer place for your thoughts"
            onPress={() =>
              Alert.alert(
                'About Notely',
                'Notely helps you capture, organize, and revisit the ideas that matter.',
              )
            }
            theme={theme}
          />
        </View>

        <View style={styles.footer}>
          <View style={[styles.footerMark, { backgroundColor: theme.colors.accentSoft }]}>
            <Ionicons name="document-text" size={17} color={theme.colors.primary} />
          </View>
          <Text style={[styles.appName, { color: theme.colors.text }]}>Notely</Text>
          <Text style={[styles.version, { color: theme.colors.textSecondary }]}>
            Version 1.0.0
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

type SettingRowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  onPress: () => void;
  theme: ReturnType<typeof useTheme>['theme'];
};

function SettingRow({
  icon,
  title,
  description,
  onPress,
  theme,
}: SettingRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.settingRow, pressed && styles.pressed]}
    >
      <View style={[styles.settingIcon, { backgroundColor: theme.colors.accentSoft }]}>
        <Ionicons name={icon} size={19} color={theme.colors.primary} />
      </View>
      <View style={styles.settingCopy}>
        <Text style={[styles.settingTitle, { color: theme.colors.text }]}>{title}</Text>
        <Text style={[styles.settingDescription, { color: theme.colors.textSecondary }]}>
          {description}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={17} color={theme.colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 32,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: 9,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 6,
  },
  groupTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 28,
    marginBottom: 10,
    marginLeft: 3,
  },
  otherGroup: {
    marginTop: 24,
  },
  settingsCard: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
  },
  settingRow: {
    minHeight: 74,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingIcon: {
    width: 39,
    height: 39,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingCopy: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  settingDescription: {
    fontSize: 11,
    marginTop: 4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 51,
  },
  pressed: {
    opacity: 0.75,
  },
  footer: {
    alignItems: 'center',
    marginTop: 35,
  },
  footerMark: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  appName: {
    fontSize: 13,
    fontWeight: '700',
  },
  version: {
    fontSize: 11,
    marginTop: 4,
  },
});
