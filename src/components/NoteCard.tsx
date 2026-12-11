import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { noteColors } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import type { Note } from '../types/note';

type NoteCardProps = {
  note: Note;
  onPress: () => void;
  onTogglePin?: () => void;
  style?: ViewStyle;
};

export default function NoteCard({
  note,
  onPress,
  onTogglePin,
  style,
}: NoteCardProps) {
  const { theme, isDarkMode } = useTheme();
  const backgroundColor = noteColors[note.color][isDarkMode ? 'dark' : 'light'];
  const updatedLabel = new Date(note.updatedAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Edit note: ${note.title}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor },
        style,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.topRow}>
        <Text
          numberOfLines={2}
          style={[styles.title, { color: theme.colors.text }]}
        >
          {note.title}
        </Text>

        {onTogglePin ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={note.isPinned ? 'Unpin note' : 'Pin note'}
            accessibilityState={{ selected: note.isPinned }}
            hitSlop={4}
            onPress={event => {
              event.stopPropagation();
              onTogglePin();
            }}
            style={styles.pinButton}
          >
            <Ionicons
              name={note.isPinned ? 'pin' : 'pin-outline'}
              size={17}
              color={note.isPinned ? theme.colors.primary : theme.colors.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>

      <Text
        numberOfLines={3}
        style={[styles.preview, { color: theme.colors.textSecondary }]}
      >
        {note.content.trim() || 'No additional details'}
      </Text>

      <View style={styles.footer}>
        <View
          style={[
            styles.category,
            { backgroundColor: isDarkMode ? '#FFFFFF12' : '#FFFFFFA8' },
          ]}
        >
          <Text style={[styles.categoryText, { color: theme.colors.text }]}>
            {note.category}
          </Text>
        </View>
        <Text style={[styles.date, { color: theme.colors.textSecondary }]}>
          {updatedLabel}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    padding: 18,
    minHeight: 166,
    justifyContent: 'space-between',
    shadowColor: '#171322',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 2,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 23,
  },
  pinButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -8,
    marginRight: -8,
  },
  preview: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
    marginBottom: 16,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  category: {
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '600',
  },
  date: {
    fontSize: 11,
  },
});
