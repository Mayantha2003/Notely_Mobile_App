import React, { useState } from 'react';
import { Pressable, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import AppInput from './AppInput';
import { useTheme } from '../context/ThemeContext';

type PasswordInputProps = {
  accessibilityLabel: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  value: string;
  autoComplete?: TextInputProps['autoComplete'];
  returnKeyType?: 'done' | 'next';
  onSubmitEditing?: () => void;
};

export default function PasswordInput({
  accessibilityLabel,
  onChangeText,
  placeholder,
  value,
  autoComplete = 'password',
  returnKeyType = 'done',
  onSubmitEditing,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const { theme } = useTheme();

  return (
    <AppInput
      accessibilityLabel={accessibilityLabel}
      autoCapitalize="none"
      autoComplete={autoComplete}
      onChangeText={onChangeText}
      onSubmitEditing={onSubmitEditing}
      placeholder={placeholder}
      rightAccessory={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          hitSlop={10}
          onPress={() => setVisible(current => !current)}
        >
          <Ionicons
            name={visible ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={theme.colors.textSecondary}
          />
        </Pressable>
      }
      returnKeyType={returnKeyType}
      secureTextEntry={!visible}
      value={value}
    />
  );
}
