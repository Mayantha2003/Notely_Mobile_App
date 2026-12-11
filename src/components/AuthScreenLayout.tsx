import React, { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import StatusMessage from './StatusMessage';
import { useTheme } from '../context/ThemeContext';

type AuthScreenLayoutProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
  error?: string | null;
  success?: string | null;
};

export default function AuthScreenLayout({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
  error,
  success,
}: AuthScreenLayoutProps) {
  const { theme, error: themeError } = useTheme();
  const displayedError = error ?? themeError;

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboard}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <View style={styles.brand}>
              <View style={[styles.brandMark, { backgroundColor: theme.colors.primaryStrong }]}>
                <Ionicons name="document-text" size={20} color="#FFFFFF" />
              </View>
              <Text style={[styles.brandName, { color: theme.colors.text }]}>
                Notely
              </Text>
            </View>

            <View style={styles.headingBlock}>
              <Text style={[styles.eyebrow, { color: theme.colors.primary }]}>
                {eyebrow}
              </Text>
              <Text style={[styles.title, { color: theme.colors.text }]}>
                {title}
              </Text>
              <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
                {subtitle}
              </Text>
            </View>

            {displayedError ? <StatusMessage message={displayedError} /> : null}
            {success ? <StatusMessage message={success} tone="success" /> : null}

            <View style={styles.form}>{children}</View>
            <View style={styles.footer}>{footer}</View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  keyboard: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 30,
  },
  content: {
    width: '100%',
    maxWidth: 500,
    alignSelf: 'center',
    paddingHorizontal: 25,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 42,
  },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  headingBlock: {
    marginBottom: 25,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
    marginBottom: 9,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    marginTop: 7,
  },
  form: {
    gap: 13,
    marginTop: 20,
  },
  footer: {
    alignItems: 'center',
    marginTop: 27,
  },
});
