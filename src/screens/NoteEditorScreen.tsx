import React, { useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  useNavigation,
  useRoute,
  type NavigationProp,
  type RouteProp,
} from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import StatusMessage from '../components/StatusMessage';
import { noteCategories, noteColors, type NoteCategory, type NoteColor } from '../constants/theme';
import { useNotes } from '../context/NotesContext';
import { useTheme } from '../context/ThemeContext';
import type { NoteDraft } from '../types/note';
import type { RootStackParamList } from '../types/navigation';

export default function NoteEditorScreen() {
  const { theme, isDarkMode } = useTheme();
  const { notes, saveNote, deleteNote, error, saving, clearError } = useNotes();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'NoteEditor'>>();
  const noteId = route.params?.noteId;
  const existingNote = notes.find(note => note.id === noteId);

  const [title, setTitle] = useState(existingNote?.title ?? '');
  const [content, setContent] = useState(existingNote?.content ?? '');
  const [category, setCategory] = useState<NoteCategory>(
    existingNote?.category ?? 'Personal',
  );
  const [color, setColor] = useState<NoteColor>(
    existingNote?.color ?? 'lavender',
  );
  const [isPinned, setIsPinned] = useState(existingNote?.isPinned ?? false);
  const [reminderEnabled, setReminderEnabled] = useState(
    existingNote?.reminderEnabled ?? false,
  );
  const [titleError, setTitleError] = useState(false);
  const contentInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const handleSave = async () => {
    clearError();
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      setTitleError(true);
      return;
    }

    const draft: NoteDraft = {
      title: trimmedTitle,
      content: content.trim(),
      category,
      color,
      isPinned,
      reminderEnabled,
    };

    const saved = await saveNote(noteId, draft);
    if (saved) {
      navigation.goBack();
    }
  };

  const handleDelete = () => {
    if (!noteId) return;

    Alert.alert(
      'Delete this note?',
      'This note will be permanently removed from your Notely account.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              clearError();
              const deleted = await deleteNote(noteId);
              if (deleted) navigation.goBack();
            })();
          },
        },
      ],
    );
  };

  const hasUnsavedChanges = existingNote
    ? title !== existingNote.title ||
      content !== existingNote.content ||
      category !== existingNote.category ||
      color !== existingNote.color ||
      isPinned !== existingNote.isPinned ||
      reminderEnabled !== existingNote.reminderEnabled
    : Boolean(
        title.trim() ||
          content.trim() ||
          category !== 'Personal' ||
          color !== 'lavender' ||
          isPinned ||
          reminderEnabled,
      );

  const handleCancel = () => {
    if (!hasUnsavedChanges) {
      navigation.goBack();
      return;
    }

    Alert.alert('Discard changes?', 'Your note edits will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => navigation.goBack(),
      },
    ]);
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoiding}
      >
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel and go back"
            accessibilityState={{ disabled: saving }}
            disabled={saving}
            onPress={handleCancel}
            style={[styles.backButton, { backgroundColor: theme.colors.surface }]}
          >
            <Ionicons name="chevron-back" size={22} color={theme.colors.text} />
          </Pressable>
          <Text style={[styles.topBarTitle, { color: theme.colors.text }]}>
            {existingNote ? 'Edit note' : 'New note'}
          </Text>
          <View style={styles.topBarSpacer} />
        </View>

        <ScrollView
          style={styles.formScroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <StatusMessage message={error} />
          <Text style={[styles.eyebrow, { color: theme.colors.primary }]}>
            YOUR THOUGHTS, YOUR SPACE
          </Text>
          <AppInput
            accessibilityLabel="Note title"
            maxLength={100}
            onChangeText={value => {
              setTitle(value);
              if (value.trim()) setTitleError(false);
            }}
            onSubmitEditing={() => contentInputRef.current?.focus()}
            placeholder="Give your note a title"
            returnKeyType="next"
            style={styles.titleInput}
            value={title}
          />
          {titleError ? (
            <Text style={[styles.errorText, { color: theme.colors.danger }]}>
              Add a title before saving.
            </Text>
          ) : null}

          <AppInput
            accessibilityLabel="Note content"
            multiline
            onChangeText={setContent}
            placeholder="Start with the thought you want to remember..."
            ref={contentInputRef}
            style={styles.contentInput}
            textAlignVertical="top"
            value={content}
          />

          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Category
          </Text>
          <View style={styles.categoryList}>
            {noteCategories.map(option => {
              const isSelected = category === option;

              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => setCategory(option)}
                  style={[
                    styles.categoryChip,
                    {
                      backgroundColor: isSelected
                        ? theme.colors.accentSoft
                        : theme.colors.surface,
                      borderColor: isSelected
                        ? theme.colors.primary
                        : theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      {
                        color: isSelected
                          ? theme.colors.primary
                          : theme.colors.textSecondary,
                      },
                    ]}
                  >
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.sectionTitle, styles.colorTitle, { color: theme.colors.text }]}>
            Note color
          </Text>
          <View style={styles.colorList}>
            {(Object.keys(noteColors) as NoteColor[]).map(option => {
              const isSelected = color === option;
              const backgroundColor = noteColors[option][isDarkMode ? 'dark' : 'light'];

              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityLabel={`${option} note color`}
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => setColor(option)}
                  style={[
                    styles.colorSwatch,
                    {
                      backgroundColor,
                      borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                    },
                  ]}
                >
                  {isSelected ? (
                    <Ionicons name="checkmark" size={18} color={theme.colors.primary} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          <View
            style={[
              styles.optionsCard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <View style={styles.optionRow}>
              <View style={[styles.optionIcon, { backgroundColor: theme.colors.accentSoft }]}>
                <Ionicons name="pin-outline" size={18} color={theme.colors.primary} />
              </View>
              <View style={styles.optionCopy}>
                <Text style={[styles.optionTitle, { color: theme.colors.text }]}>
                  Pin this note
                </Text>
                <Text style={[styles.optionDescription, { color: theme.colors.textSecondary }]}>
                  Keep it close on your Home screen
                </Text>
              </View>
              <Switch
                accessibilityLabel="Pin this note"
                value={isPinned}
                onValueChange={setIsPinned}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                thumbColor={theme.colors.white}
              />
            </View>
            <View style={[styles.optionDivider, { backgroundColor: theme.colors.border }]} />
            <View style={styles.optionRow}>
              <View style={[styles.optionIcon, { backgroundColor: theme.colors.accentSoft }]}>
                <Ionicons
                  name="notifications-outline"
                  size={18}
                  color={theme.colors.primary}
                />
              </View>
              <View style={styles.optionCopy}>
                <Text style={[styles.optionTitle, { color: theme.colors.text }]}>
                  Reminder
                </Text>
                <Text style={[styles.optionDescription, { color: theme.colors.textSecondary }]}>
                  {reminderEnabled ? 'Reminder option is on' : 'Add a reminder later'}
                </Text>
              </View>
              <Switch
                accessibilityLabel="Enable reminder"
                value={reminderEnabled}
                onValueChange={setReminderEnabled}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                thumbColor={theme.colors.white}
              />
            </View>
          </View>
        </ScrollView>
        <View
          style={[
            styles.actions,
            { backgroundColor: theme.colors.background, borderTopColor: theme.colors.border },
          ]}
        >
          <AppButton
            title={existingNote ? 'Save changes' : 'Save note'}
            onPress={() => void handleSave()}
            loading={saving}
            style={styles.saveButton}
          />
          <View style={styles.secondaryActions}>
            {existingNote ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: saving }}
                onPress={handleDelete}
                disabled={saving}
                style={styles.deleteButton}
              >
                <Ionicons name="trash-outline" size={16} color={theme.colors.danger} />
                <Text style={[styles.deleteText, { color: theme.colors.danger }]}>
                  Delete note
                </Text>
              </Pressable>
            ) : (
              <View style={styles.actionSpacer} />
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: saving }}
              disabled={saving}
              onPress={handleCancel}
              style={styles.cancelButton}
            >
              <Text style={[styles.cancelText, { color: theme.colors.textSecondary }]}>
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  keyboardAvoiding: {
    flex: 1,
  },
  topBar: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  topBarTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  topBarSpacer: {
    width: 44,
  },
  formScroll: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 25,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 12,
  },
  titleInput: {
    fontSize: 23,
    fontWeight: '700',
    paddingVertical: 15,
  },
  errorText: {
    fontSize: 12,
    marginTop: 6,
    marginLeft: 3,
  },
  contentInput: {
    minHeight: 180,
    fontSize: 15,
    lineHeight: 23,
    paddingTop: 15,
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 23,
    marginBottom: 11,
  },
  categoryList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 13,
    minHeight: 44,
    justifyContent: 'center',
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
  },
  colorTitle: {
    marginTop: 21,
  },
  colorList: {
    flexDirection: 'row',
    gap: 13,
  },
  colorSwatch: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionsCard: {
    borderWidth: 1,
    borderRadius: 19,
    paddingHorizontal: 14,
    marginTop: 23,
  },
  optionRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  optionIcon: {
    width: 37,
    height: 37,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionCopy: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  optionDescription: {
    fontSize: 11,
    marginTop: 4,
  },
  optionDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 48,
  },
  saveButton: {
    marginTop: 0,
  },
  actions: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 8,
  },
  secondaryActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionSpacer: {
    flex: 1,
  },
  cancelButton: {
    minHeight: 44,
    minWidth: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
  },
  deleteText: {
    fontSize: 13,
    fontWeight: '700',
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
