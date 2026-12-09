import React from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  type TextInputProps,
} from 'react-native';

import { useTheme } from '../context/ThemeContext';

type AppInputProps = TextInputProps & {
  icon?: React.ReactNode;
};

export default function AppInput({
  icon,
  style,
  ...props
}: AppInputProps) {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
      ]}
    >
      {icon}

      <TextInput
        placeholderTextColor={theme.colors.textSecondary}
        style={[
          styles.input,
          { color: theme.colors.text },
          style,
        ]}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 12,
  },
});
