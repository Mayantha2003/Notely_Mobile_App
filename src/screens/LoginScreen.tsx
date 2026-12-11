import React, { useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  useNavigation,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import AuthScreenLayout from '../components/AuthScreenLayout';
import PasswordInput from '../components/PasswordInput';
import { firebaseConfigured, firebaseSetupMessage } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { AuthStackParamList } from '../types/navigation';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const { theme } = useTheme();
  const { login, resetPassword, error, clearError } = useAuth();
  const navigation =
    useNavigation<NativeStackNavigationProp<AuthStackParamList, 'Login'>>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const passwordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const clearFeedback = () => {
    setFormError(null);
    setSuccess(null);
    clearError();
  };

  const handleLogin = async () => {
    clearFeedback();
    const normalizedEmail = email.trim();

    if (!emailPattern.test(normalizedEmail)) {
      setFormError('Enter a valid email address.');
      return;
    }

    if (!password) {
      setFormError('Enter your password to continue.');
      return;
    }

    setWorking(true);
    await login(normalizedEmail, password);
    setWorking(false);
  };

  const handlePasswordReset = async () => {
    clearFeedback();
    const normalizedEmail = email.trim();

    if (!emailPattern.test(normalizedEmail)) {
      setFormError('Enter your email address first so we can send a reset link.');
      return;
    }

    setWorking(true);
    const sent = await resetPassword(normalizedEmail);
    setWorking(false);

    if (sent) {
      setSuccess('If an account exists for this email, a password reset link is on its way.');
    }
  };

  const message = formError ?? error ?? firebaseSetupMessage;

  return (
    <AuthScreenLayout
      eyebrow="WELCOME BACK"
      title="A clear mind starts here."
      subtitle="Sign in to pick up right where your thoughts left off."
      error={message}
      success={success}
      footer={
        <View style={styles.footerRow}>
          <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}>
            New to Notely?
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              clearFeedback();
              navigation.navigate('Register');
            }}
            hitSlop={8}
          >
            <Text style={[styles.link, { color: theme.colors.primary }]}>
              Create an account
            </Text>
          </Pressable>
        </View>
      }
    >
      <AppInput
        accessibilityLabel="Email address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        editable={!working}
        keyboardType="email-address"
        onChangeText={value => {
          setEmail(value);
          if (formError) setFormError(null);
          if (success) setSuccess(null);
        }}
        placeholder="Email address"
        onSubmitEditing={() => passwordInputRef.current?.focus()}
        returnKeyType="next"
        textContentType="emailAddress"
        value={email}
        icon={
          <Ionicons
            name="mail-outline"
            size={18}
            color={theme.colors.textSecondary}
            style={styles.fieldIcon}
          />
        }
      />

      <PasswordInput
        accessibilityLabel="Password"
        autoComplete="current-password"
        editable={!working}
        onSubmitEditing={() => void handleLogin()}
        onChangeText={value => {
          setPassword(value);
          if (formError) setFormError(null);
        }}
        placeholder="Password"
        ref={passwordInputRef}
        returnKeyType="done"
        value={password}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: working || !firebaseConfigured }}
        disabled={working || !firebaseConfigured}
        onPress={() => void handlePasswordReset()}
        style={styles.forgotButton}
      >
        <Text style={[styles.forgotText, { color: theme.colors.primary }]}>
          Forgot password?
        </Text>
      </Pressable>

      <AppButton
        title="Sign in"
        onPress={() => void handleLogin()}
        loading={working}
        disabled={!firebaseConfigured}
        style={styles.submitButton}
      />
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  fieldIcon: {
    marginRight: 10,
  },
  forgotButton: {
    alignSelf: 'flex-end',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '700',
  },
  submitButton: {
    marginTop: 6,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
  },
  footerText: {
    fontSize: 13,
  },
  link: {
    fontSize: 13,
    fontWeight: '700',
  },
});
