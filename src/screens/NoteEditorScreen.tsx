
import React, { useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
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
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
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
import { noteColors, type NoteCategory, type NoteColor } from '../constants/theme';
import { useNotes } from '../context/NotesContext';
import { useTheme } from '../context/ThemeContext';
import { requestReminderPermission } from '../services/reminderService';
import type { ExpirationMinutes, NoteDraft } from '../types/note';
import type { RootStackParamList } from '../types/navigation';
import { getExpirationDate } from '../services/expirationService';

type ReminderPickerMode = 'date' | 'time';

function getDefaultReminderDate() {
  const date = new Date(Date.now() + 60 * 60 * 1000);
  date.setSeconds(0, 0);
  date.setMinutes(Math.ceil(date.getMinutes() / 5) * 5);
  return date;
}

function getStartOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

export default function NoteEditorScreen() {
  const { theme, isDarkMode } = useTheme();
  const {
    notes,
    categories,
    saveNote,
    deleteNote,
    error,
    saving,
    clearError,
  } = useNotes();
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
  const [expirationMinutes, setExpirationMinutes] =
    useState<ExpirationMinutes | null>(existingNote?.expirationMinutes ?? null);
  const [expirationChanged, setExpirationChanged] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(
    existingNote?.reminderEnabled ?? false,
  );
  const [reminderAt, setReminderAt] = useState<string | null>(
    existingNote?.reminderAt ?? null,
  );
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [pickerMode, setPickerMode] = useState<ReminderPickerMode | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerDraft, setPickerDraft] = useState<Date>(() => {
    const savedDate = existingNote?.reminderAt
      ? new Date(existingNote.reminderAt)
      : null;
    return savedDate && Number.isFinite(savedDate.getTime())
      ? savedDate
      : getDefaultReminderDate();
  });
  const [titleError, setTitleError] = useState(false);
  const contentInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const handleReminderToggle = async (enabled: boolean) => {
    setReminderError(null);

    if (!enabled) {
      setReminderEnabled(false);
      setReminderAt(null);
      setPickerMode(null);
      setPickerVisible(false);
      return;
    }

    try {
      const permissionGranted = await requestReminderPermission();

      if (!permissionGranted) {
        setReminderError(
          Platform.OS === 'web'
            ? 'Local reminders are available in the Notely mobile app.'
            : 'Notification permission was denied. Allow notifications in device Settings to use reminders.',
        );
        return;
      }

      const savedDate = reminderAt ? new Date(reminderAt) : null;
      const nextDate =
        savedDate &&
        Number.isFinite(savedDate.getTime()) &&
        savedDate.getTime() > Date.now()
          ? savedDate
          : getDefaultReminderDate();

      setReminderEnabled(true);
      setPickerDraft(nextDate);
      setPickerMode('date');
      setPickerVisible(Platform.OS === 'ios');
    } catch {
      setReminderError(
        'Could not request notification permission. Please try again.',
      );
    }
  };

  const openReminderPicker = (mode: ReminderPickerMode) => {
    const savedDate = reminderAt ? new Date(reminderAt) : null;
    const nextDate =
      savedDate &&
      Number.isFinite(savedDate.getTime()) &&
      savedDate.getTime() > Date.now()
        ? savedDate
        : getDefaultReminderDate();

    setPickerDraft(nextDate);
    setPickerMode(mode);
    setPickerVisible(Platform.OS === 'ios');
  };

  const handleAndroidPickerChange = (
    event: DateTimePickerEvent,
    selectedDate?: Date,
  ) => {
    setPickerMode(null);

    if (event.type !== 'set' || !selectedDate) {
      return;
    }

    if (!Number.isFinite(selectedDate.getTime())) {
      setReminderError('Choose a valid date and time for this reminder.');
      return;
    }

    setReminderAt(selectedDate.toISOString());
    setReminderError(null);
  };

  const handleIosPickerDone = () => {
    if (!Number.isFinite(pickerDraft.getTime())) {
      setReminderError('Choose a valid date and time for this reminder.');
      return;
    }

    setReminderAt(pickerDraft.toISOString());
    setReminderError(null);
    setPickerVisible(false);
    setPickerMode(null);
  };

  const handleSave = async () => {
    clearError();
    setReminderError(null);

    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      setTitleError(true);
      return;
    }

    if (reminderEnabled) {
      const reminderTime = reminderAt
        ? new Date(reminderAt).getTime()
        : Number.NaN;

      if (!Number.isFinite(reminderTime)) {
        setReminderError('Choose a valid date and time for this reminder.');
        return;
      }

      if (reminderTime <= Date.now()) {
        setReminderError('Choose a reminder time in the future.');
        return;
      }
    }

    const draft: NoteDraft = {
      title: trimmedTitle,
      content: content.trim(),
      category,
      color,
      isPinned,
      reminderEnabled,
      reminderAt: reminderEnabled ? reminderAt : null,
      expirationMinutes,
      expiresAt:
        expirationMinutes === null
          ? null
          : existingNote && !expirationChanged
            ? existingNote.expiresAt
            : getExpirationDate(expirationMinutes),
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
      reminderEnabled !== existingNote.reminderEnabled ||
      reminderAt !== existingNote.reminderAt ||
      expirationMinutes !== existingNote.expirationMinutes ||
      expirationChanged
    : Boolean(
        title.trim() ||
          content.trim() ||
          category !== 'Personal' ||
          color !== 'lavender' ||
          isPinned ||
          reminderEnabled ||
          reminderAt ||
          expirationMinutes !== null,
      );

  const expirationDescription =
    expirationMinutes === null
      ? 'This note will stay saved'
      : existingNote && !expirationChanged && existingNote.expiresAt
        ? `Expires ${new Date(existingNote.expiresAt).toLocaleString(undefined, {
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          })}`
        : `Automatically deletes ${expirationMinutes} minutes after saving`;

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
            style={[
              styles.backButton,
              { backgroundColor: theme.colors.surface },
            ]}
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
          <StatusMessage message={reminderError ?? error} />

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
            {categories.map(option => {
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

          <Text
            style={[
              styles.sectionTitle,
              styles.colorTitle,
              { color: theme.colors.text },
            ]}
          >
            Note color
          </Text>

          <View style={styles.colorList}>
            {(Object.keys(noteColors) as NoteColor[]).map(option => {
              const isSelected = color === option;
              const backgroundColor =
                noteColors[option][isDarkMode ? 'dark' : 'light'];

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
                      borderColor: isSelected
                        ? theme.colors.primary
                        : theme.colors.border,
                    },
                  ]}
                >
                  {isSelected ? (
                    <Ionicons
                      name="checkmark"
                      size={18}
                      color={theme.colors.primary}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          <View
            style={[
              styles.optionsCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <View style={styles.optionRow}>
              <View
                style={[
                  styles.optionIcon,
                  { backgroundColor: theme.colors.accentSoft },
                ]}
              >
                <Ionicons
                  name="pin-outline"
                  size={18}
                  color={theme.colors.primary}
                />
              </View>

              <View style={styles.optionCopy}>
                <Text style={[styles.optionTitle, { color: theme.colors.text }]}>
                  Pin this note
                </Text>
                <Text
                  style={[
                    styles.optionDescription,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  Keep it close on your Home screen
                </Text>
              </View>

              <View style={styles.switchSlot}>
                <Switch
                  accessibilityLabel="Pin this note"
                  value={isPinned}
                  onValueChange={setIsPinned}
                  trackColor={{
                    false: theme.colors.border,
                    true: theme.colors.primary,
                  }}
                  thumbColor={theme.colors.white}
                />
              </View>
            </View>

            <View
              style={[
                styles.optionDivider,
                { backgroundColor: theme.colors.border },
              ]}
            />

            <View style={styles.optionRow}>
              <View
                style={[
                  styles.optionIcon,
                  { backgroundColor: theme.colors.accentSoft },
                ]}
              >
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
                <Text
                  style={[
                    styles.optionDescription,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {reminderEnabled
                    ? reminderAt
                      ? 'Reminder date and time selected'
                      : 'Choose when Notely should remind you'
                    : 'Choose a date and time later'}
                </Text>
              </View>

              <View style={styles.switchSlot}>
                <Switch
                  accessibilityLabel="Enable reminder"
                  value={reminderEnabled}
                  onValueChange={value => void handleReminderToggle(value)}
                  disabled={saving}
                  trackColor={{
                    false: theme.colors.border,
                    true: theme.colors.primary,
                  }}
                  thumbColor={theme.colors.white}
                />
              </View>
            </View>

            {reminderEnabled ? (
              <View style={styles.reminderControls}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Choose reminder date"
                  disabled={saving}
                  onPress={() => openReminderPicker('date')}
                  style={[
                    styles.reminderChoice,
                    {
                      backgroundColor: theme.colors.surfaceMuted,
                      borderColor: theme.colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={17}
                    color={theme.colors.primary}
                  />
                  <Text
                    style={[
                      styles.reminderChoiceText,
                      { color: theme.colors.text },
                    ]}
                  >
                    {reminderAt &&
                    Number.isFinite(new Date(reminderAt).getTime())
                      ? new Date(reminderAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : 'Choose date'}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Choose reminder time"
                  disabled={saving}
                  onPress={() => openReminderPicker('time')}
                  style={[
                    styles.reminderChoice,
                    {
                      backgroundColor: theme.colors.surfaceMuted,
                      borderColor: theme.colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name="time-outline"
                    size={17}
                    color={theme.colors.primary}
                  />
                  <Text
                    style={[
                      styles.reminderChoiceText,
                      { color: theme.colors.text },
                    ]}
                  >
                    {reminderAt &&
                    Number.isFinite(new Date(reminderAt).getTime())
                      ? new Date(reminderAt).toLocaleTimeString(undefined, {
                          hour: 'numeric',
                          minute: '2-digit',
                        })
                      : 'Choose time'}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            <View
              style={[
                styles.optionDivider,
                { backgroundColor: theme.colors.border },
              ]}
            />

            <View style={styles.expirationHeader}>
              <View
                style={[
                  styles.optionIcon,
                  { backgroundColor: theme.colors.accentSoft },
                ]}
              >
                <Ionicons
                  name="hourglass-outline"
                  size={18}
                  color={theme.colors.primary}
                />
              </View>

              <View style={styles.optionCopy}>
                <Text style={[styles.optionTitle, { color: theme.colors.text }]}>
                  Auto-delete
                </Text>
                <Text
                  style={[
                    styles.optionDescription,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {expirationDescription}
                </Text>
              </View>
            </View>

            <View style={styles.expirationControls}>
              {(
                [
                  { label: '5 minutes', value: 5 },
                  { label: '10 minutes', value: 10 },
                  { label: '15 minutes', value: 15 },
                  { label: 'Never', value: null },
                ] as const
              ).map(option => {
                const isSelected = expirationMinutes === option.value;

                return (
                  <Pressable
                    key={option.label}
                    accessibilityRole="button"
                    accessibilityState={{
                      selected: isSelected,
                      disabled: saving,
                    }}
                    disabled={saving}
                    onPress={() => {
                      setExpirationMinutes(option.value);
                      setExpirationChanged(true);
                    }}
                    style={[
                      styles.expirationChoice,
                      {
                        backgroundColor: isSelected
                          ? theme.colors.accentSoft
                          : theme.colors.surfaceMuted,
                        borderColor: isSelected
                          ? theme.colors.primary
                          : theme.colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.expirationChoiceText,
                        {
                          color: isSelected
                            ? theme.colors.primary
                            : theme.colors.textSecondary,
                        },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </ScrollView>

        <View
          style={[
            styles.actions,
            {
              backgroundColor: theme.colors.background,
              borderTopColor: theme.colors.border,
            },
          ]}
        >
          <AppButton
            title={existingNote ? 'Save changes' : 'Save note'}
            onPress={() => void handleSave()}
            loading={saving}
            style={styles.saveButton}
          />

          <View
            style={[
              styles.secondaryActions,
              !existingNote && styles.newNoteSecondaryActions,
            ]}
          >
            {existingNote ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: saving }}
                onPress={handleDelete}
                disabled={saving}
                style={styles.deleteButton}
              >
                <Ionicons
                  name="trash-outline"
                  size={16}
                  color={theme.colors.danger}
                />
                <Text
                  style={[styles.deleteText, { color: theme.colors.danger }]}
                >
                  Delete note
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: saving }}
              disabled={saving}
              onPress={handleCancel}
              style={styles.cancelButton}
            >
              <Text
                style={[
                  styles.cancelText,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>

        {Platform.OS !== 'ios' && pickerMode ? (
          <DateTimePicker
            value={pickerDraft}
            mode={pickerMode}
            minimumDate={
              pickerMode === 'date' ? getStartOfToday() : undefined
            }
            onChange={handleAndroidPickerChange}
          />
        ) : null}

        {Platform.OS === 'ios' ? (
          <Modal
            animationType="slide"
            transparent
            visible={pickerVisible}
            onRequestClose={() => {
              setPickerVisible(false);
              setPickerMode(null);
            }}
          >
            <View style={styles.pickerOverlay}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close date and time picker"
                onPress={() => {
                  setPickerVisible(false);
                  setPickerMode(null);
                }}
                style={StyleSheet.absoluteFill}
              />

              <View
                style={[
                  styles.pickerSheet,
                  { backgroundColor: theme.colors.surface },
                ]}
              >
                <View style={styles.pickerHeader}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      setPickerVisible(false);
                      setPickerMode(null);
                    }}
                    style={styles.pickerHeaderButton}
                  >
                    <Text
                      style={[
                        styles.pickerCancel,
                        { color: theme.colors.textSecondary },
                      ]}
                    >
                      Cancel
                    </Text>
                  </Pressable>

                  <Text
                    style={[styles.pickerTitle, { color: theme.colors.text }]}
                  >
                    Reminder
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    onPress={handleIosPickerDone}
                    style={styles.pickerHeaderButton}
                  >
                    <Text
                      style={[
                        styles.pickerDone,
                        { color: theme.colors.primary },
                      ]}
                    >
                      Done
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.pickerModeRow}>
                  {(['date', 'time'] as const).map(mode => (
                    <Pressable
                      key={mode}
                      accessibilityRole="button"
                      accessibilityState={{ selected: pickerMode === mode }}
                      onPress={() => setPickerMode(mode)}
                      style={[
                        styles.pickerModeButton,
                        {
                          backgroundColor:
                            pickerMode === mode
                              ? theme.colors.accentSoft
                              : theme.colors.surface,
                          borderColor:
                            pickerMode === mode
                              ? theme.colors.primary
                              : theme.colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pickerModeText,
                          {
                            color:
                              pickerMode === mode
                                ? theme.colors.primary
                                : theme.colors.textSecondary,
                          },
                        ]}
                      >
                        {mode === 'date' ? 'Date' : 'Time'}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {pickerMode ? (
                  <DateTimePicker
                    value={pickerDraft}
                    mode={pickerMode}
                    display="spinner"
                    minimumDate={
                      pickerMode === 'date' ? getStartOfToday() : undefined
                    }
                    onValueChange={(_event, selectedDate) =>
                      setPickerDraft(selectedDate)
                    }
                  />
                ) : null}
              </View>
            </View>
          </Modal>
        ) : null}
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
    paddingTop: 16,
    paddingBottom: 25,
  },
  eyebrow: {
    minHeight: 20,
    flexShrink: 0,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    lineHeight: 16,
    marginBottom: 14,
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
    paddingBottom: 3,
  },
  optionRow: {
    minHeight: 80,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 11,
    paddingVertical: 10,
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
    justifyContent: 'center',
  },
  optionTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  optionDescription: {
    fontSize: 11,
    marginTop: 4,
  },
  switchSlot: {
    minWidth: 52,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 48,
  },
  reminderControls: {
    flexDirection: 'row',
    gap: 9,
    paddingBottom: 13,
  },
  expirationHeader: {
    minHeight: 74,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 10,
  },
  expirationControls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 13,
  },
  expirationChoice: {
    minHeight: 42,
    flexGrow: 1,
    flexBasis: '40%',
    borderWidth: 1,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  expirationChoiceText: {
    fontSize: 12,
    fontWeight: '700',
  },
  reminderChoice: {
    minHeight: 44,
    flex: 1,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  reminderChoiceText: {
    fontSize: 12,
    fontWeight: '600',
  },
  pickerOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: '#00000066',
  },
  pickerSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 28,
  },
  pickerHeader: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  pickerHeaderButton: {
    minHeight: 44,
    minWidth: 58,
    justifyContent: 'center',
  },
  pickerTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  pickerCancel: {
    fontSize: 14,
  },
  pickerDone: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'right',
  },
  pickerModeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
  },
  pickerModeButton: {
    minWidth: 90,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
  },
  pickerModeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  saveButton: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    marginTop: 0,
  },
  actions: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 12,
  },
  secondaryActions: {
    minHeight: 48,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  newNoteSecondaryActions: {
    justifyContent: 'center',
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
