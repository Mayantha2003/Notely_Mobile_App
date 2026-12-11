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
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { firebaseConfigured, firebaseSetupMessage } from '../services/firebase';
import type { AuthStackParamList } from '../types/navigation';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterScreen() {
  const { theme } = useTheme();
  const { register, error, clearError } = useAuth();
  const navigation =
    useNavigation<NativeStackNavigationProp<AuthStackParamList, 'Register'>>();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const emailInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const passwordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const confirmPasswordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const clearFeedback = () => {
    setFormError(null);
    clearError();
  };

  const handleRegister = async () => {
    clearFeedback();
    const normalizedEmail = email.trim();

    if (fullName.trim().length < 2) {
      setFormError('Enter your full name to create your profile.');
      return;
    }

    if (!emailPattern.test(normalizedEmail)) {
      setFormError('Enter a valid email address.');
      return;
    }

    if (password.length < 8) {
      setFormError('Choose a password with at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setFormError('Your passwords do not match.');
      return;
    }

    setWorking(true);
    await register(fullName.trim(), normalizedEmail, password);
    setWorking(false);
  };

  const message = formError ?? error ?? firebaseSetupMessage;

  return (
    <AuthScreenLayout
      eyebrow="A FRESH START"
      title="Make room for ideas."
      subtitle="Create your account and keep the thoughts that matter close."
      error={message}
      footer={
        <View style={styles.footerRow}>
          <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}>
            Already have an account?
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              clearFeedback();
              navigation.navigate('Login');
            }}
            hitSlop={8}
          >
            <Text style={[styles.link, { color: theme.colors.primary }]}>
              Sign in
            </Text>
          </Pressable>
        </View>
      }
    >
      <AppInput
        accessibilityLabel="Full name"
        autoCapitalize="words"
        autoComplete="name"
        editable={!working}
        onChangeText={value => {
          setFullName(value);
          if (formError) setFormError(null);
        }}
        placeholder="Full name"
        onSubmitEditing={() => emailInputRef.current?.focus()}
        returnKeyType="next"
        textContentType="name"
        value={fullName}
        icon={
          <Ionicons
            name="person-outline"
            size={18}
            color={theme.colors.textSecondary}
            style={styles.fieldIcon}
          />
        }
      />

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
        }}
        placeholder="Email address"
        onSubmitEditing={() => passwordInputRef.current?.focus()}
        ref={emailInputRef}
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
        autoComplete="new-password"
        editable={!working}
        onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
        onChangeText={value => {
          setPassword(value);
          if (formError) setFormError(null);
        }}
        placeholder="Create password (8+ characters)"
        ref={passwordInputRef}
        returnKeyType="next"
        value={password}
      />

      <PasswordInput
        accessibilityLabel="Confirm password"
        autoComplete="new-password"
        editable={!working}
        onSubmitEditing={() => void handleRegister()}
        onChangeText={value => {
          setConfirmPassword(value);
          if (formError) setFormError(null);
        }}
        placeholder="Confirm password"
        ref={confirmPasswordInputRef}
        returnKeyType="done"
        value={confirmPassword}
      />

      <View style={styles.privacyNote}>
        <Ionicons
          name="lock-closed-outline"
          size={15}
          color={theme.colors.textSecondary}
        />
        <Text style={[styles.privacyText, { color: theme.colors.textSecondary }]}>
          Your notes are private to your account.
        </Text>
      </View>

      <AppButton
        title="Create account"
        onPress={() => void handleRegister()}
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
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 3,
    marginBottom: 4,
  },
  privacyText: {
    fontSize: 11,
  },
  submitButton: {
    marginTop: 4,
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
