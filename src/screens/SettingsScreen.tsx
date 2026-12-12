
import React from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import StatusMessage from '../components/StatusMessage';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useNotes } from '../context/NotesContext';

export default function SettingsScreen() {
  const { theme, isDarkMode, toggleTheme, error: themeError } = useTheme();
  const { user, logout, error: authError, clearError } = useAuth();
  const { error: notesError } = useNotes();

  const [loggingOut, setLoggingOut] = React.useState(false);
  const [notificationsGranted, setNotificationsGranted] =
    React.useState<boolean | null>(null);
  const [notificationError, setNotificationError] =
    React.useState<string | null>(null);
  const [checkingNotifications, setCheckingNotifications] =
    React.useState(false);

  const manageNotifications = async () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Notifications',
        'Local notifications are available in the Notely mobile app.',
      );
      return;
    }

    setCheckingNotifications(true);
    setNotificationError(null);

    try {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'Notely reminders',
          importance: AndroidImportance.DEFAULT,
        });
      }

      const currentPermission = await Notifications.getPermissionsAsync();
      const permission = currentPermission.granted
        ? currentPermission
        : await Notifications.requestPermissionsAsync();

      setNotificationsGranted(permission.granted);

      if (permission.granted) {
        Alert.alert(
          'Notifications enabled',
          'Notely can now send local notifications when reminders are scheduled.',
        );
      } else {
        Alert.alert(
          'Notifications are off',
          'Enable notifications in your device settings to receive reminders.',
          [
            { text: 'Not now', style: 'cancel' },
            {
              text: 'Open settings',
              onPress: () => {
                void Linking.openSettings().catch(() => {
                  setNotificationError(
                    'Could not open device settings. Please open them manually.',
                  );
                });
              },
            },
          ],
        );
      }
    } catch {
      setNotificationError(
        'Could not check notification permissions. Please try again.',
      );
    } finally {
      setCheckingNotifications(false);
    }
  };

  const confirmSignOut = () => {
    Alert.alert(
      'Sign out of Notely?',
      'Your notes will be available when you sign in again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: () => {
            clearError();
            setLoggingOut(true);

            void logout().then(signedOut => {
              if (!signedOut) setLoggingOut(false);
            });
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[
        styles.safeArea,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.eyebrow, { color: theme.colors.primary }]}>
          MAKE IT YOURS
        </Text>

        <Text style={[styles.title, { color: theme.colors.text }]}>
          Settings
        </Text>

        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          A few details to make Notely feel like yours.
        </Text>

        <StatusMessage
          message={
            authError ?? notesError ?? themeError ?? notificationError
          }
        />

        <Text style={[styles.groupTitle, { color: theme.colors.textSecondary }]}>
          APPEARANCE
        </Text>

        <View
          style={[
            styles.settingsCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.settingRow}>
            <View
              style={[
                styles.settingIcon,
                { backgroundColor: theme.colors.accentSoft },
              ]}
            >
              <Ionicons
                name={isDarkMode ? 'moon' : 'sunny-outline'}
                size={19}
                color={theme.colors.primary}
              />
            </View>

            <View style={styles.settingCopy}>
              <Text
                style={[styles.settingTitle, { color: theme.colors.text }]}
              >
                Dark mode
              </Text>

              <Text
                style={[
                  styles.settingDescription,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Easier on the eyes in low light
              </Text>
            </View>

            <View style={styles.switchSlot}>
              <Switch
                accessibilityLabel="Dark mode"
                value={isDarkMode}
                onValueChange={toggleTheme}
                trackColor={{
                  false: theme.colors.border,
                  true: theme.colors.primary,
                }}
                thumbColor={theme.colors.white}
              />
            </View>
          </View>
        </View>

        <Text
          style={[
            styles.groupTitle,
            styles.otherGroup,
            { color: theme.colors.textSecondary },
          ]}
        >
          PREFERENCES
        </Text>

        <View
          style={[
            styles.settingsCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <SettingRow
            icon="notifications-outline"
            title="Notifications"
            description={
              notificationsGranted === true
                ? 'Local notifications are enabled'
                : notificationsGranted === false
                  ? 'Tap to allow local notifications'
                  : 'Manage local notification access'
            }
            onPress={() => void manageNotifications()}
            theme={theme}
            loading={checkingNotifications}
          />
        </View>

        <Text
          style={[
            styles.groupTitle,
            styles.otherGroup,
            { color: theme.colors.textSecondary },
          ]}
        >
          ACCOUNT
        </Text>

        <View
          style={[
            styles.settingsCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <SettingRow
            icon="log-out-outline"
            title="Sign out"
            description={user?.email ?? 'Sign out of your Notely account'}
            onPress={confirmSignOut}
            theme={theme}
            loading={loggingOut}
          />
        </View>

        <Text
          style={[
            styles.groupTitle,
            styles.otherGroup,
            { color: theme.colors.textSecondary },
          ]}
        >
          ABOUT
        </Text>

        <View
          style={[
            styles.settingsCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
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
          <View
            style={[
              styles.footerMark,
              { backgroundColor: theme.colors.accentSoft },
            ]}
          >
            <Ionicons
              name="document-text"
              size={17}
              color={theme.colors.primary}
            />
          </View>

          <Text style={[styles.appName, { color: theme.colors.text }]}>
            Notely
          </Text>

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
  loading?: boolean;
};

function SettingRow({
  icon,
  title,
  description,
  onPress,
  theme,
  loading = false,
}: SettingRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: loading, busy: loading }}
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingRow,
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.settingIcon,
          { backgroundColor: theme.colors.accentSoft },
        ]}
      >
        <Ionicons name={icon} size={19} color={theme.colors.primary} />
      </View>

      <View style={styles.settingCopy}>
        <Text style={[styles.settingTitle, { color: theme.colors.text }]}>
          {title}
        </Text>

        <Text
          style={[
            styles.settingDescription,
            { color: theme.colors.textSecondary },
          ]}
        >
          {description}
        </Text>
      </View>

      <View style={styles.settingTrailing}>
        {loading ? (
          <ActivityIndicator color={theme.colors.primary} size="small" />
        ) : (
          <Ionicons
            name="chevron-forward"
            size={17}
            color={theme.colors.textSecondary}
          />
        )}
      </View>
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
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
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
    justifyContent: 'center',
  },
  settingTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  settingDescription: {
    fontSize: 11,
    marginTop: 4,
  },
  switchSlot: {
    minWidth: 52,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTrailing: {
    minWidth: 24,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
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
