import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  type TextInputProps,
} from 'react-native';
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
  onSubmitEditing?: TextInputProps['onSubmitEditing'];
  editable?: TextInputProps['editable'];
};

const PasswordInput = React.forwardRef<
  React.ComponentRef<typeof TextInput>,
  PasswordInputProps
>(
  function PasswordInput({
    accessibilityLabel,
    onChangeText,
    placeholder,
    value,
    autoComplete = 'password',
    returnKeyType = 'done',
    onSubmitEditing,
    editable,
  }, ref) {
    const [visible, setVisible] = useState(false);
    const { theme } = useTheme();

    return (
      <AppInput
        ref={ref}
        accessibilityLabel={accessibilityLabel}
        autoCapitalize="none"
        autoComplete={autoComplete}
        editable={editable}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
        placeholder={placeholder}
        rightAccessory={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}
            accessibilityState={{ disabled: editable === false }}
            disabled={editable === false}
            hitSlop={10}
            onPress={() => setVisible(current => !current)}
            style={styles.visibilityButton}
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
  },
);

export default PasswordInput;

const styles = StyleSheet.create({
  visibilityButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
