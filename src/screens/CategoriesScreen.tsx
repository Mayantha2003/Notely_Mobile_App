import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  useNavigation,
  type NavigationProp,
} from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import NoteCard from '../components/NoteCard';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import StatusMessage from '../components/StatusMessage';
import { useNotes } from '../context/NotesContext';
import { useTheme } from '../context/ThemeContext';
import type { NoteCategory } from '../constants/theme';
import type { RootStackParamList } from '../types/navigation';

const categoryIcons: Record<NoteCategory, keyof typeof Ionicons.glyphMap> = {
  Personal: 'person-outline',
  Work: 'briefcase-outline',
  Ideas: 'bulb-outline',
  Study: 'book-outline',
  Other: 'albums-outline',
};

export default function CategoriesScreen() {
  const { theme } = useTheme();
  const {
    notes,
    categories,
    categoriesLoading,
    categoriesError,
    loading,
    saving,
    error,
    addCategory,
    clearError,
  } = useNotes();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [selectedCategory, setSelectedCategory] = useState<NoteCategory | null>(null);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [categoryName, setCategoryName] = useState('');

  const filteredNotes = useMemo(
    () =>
      notes
        .filter(note => note.category === selectedCategory)
        .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt)),
    [notes, selectedCategory],
  );

  const handleAddCategory = async () => {
    clearError();
    const created = await addCategory(categoryName);
    if (created) {
      setCategoryName('');
      setCategoryModalVisible(false);
    }
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.eyebrow, { color: theme.colors.primary }]}>
          YOUR LIBRARY
        </Text>
        <Text style={[styles.title, { color: theme.colors.text }]}>Categories</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          A little structure for all your thoughts.
        </Text>

        <StatusMessage message={categoriesError ?? error} />
        {loading || categoriesLoading ? (
          <ActivityIndicator
            color={theme.colors.primary}
            style={styles.loading}
          />
        ) : null}

        <View style={styles.categoryList}>
          {categories.map(category => {
            const count = notes.filter(note => note.category === category).length;
            const isSelected = selectedCategory === category;

            return (
              <Pressable
                key={category}
                accessibilityRole="button"
                accessibilityLabel={`${category}, ${count} ${count === 1 ? 'note' : 'notes'}`}
                accessibilityState={{ selected: isSelected }}
                onPress={() =>
                  setSelectedCategory(current =>
                    current === category ? null : category,
                  )
                }
                style={({ pressed }) => [
                  styles.categoryCard,
                  {
                    backgroundColor: isSelected
                      ? theme.colors.accentSoft
                      : theme.colors.surface,
                    borderColor: isSelected
                      ? theme.colors.primary
                      : theme.colors.border,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.categoryIcon,
                    { backgroundColor: theme.colors.accentSoft },
                  ]}
                >
                  <Ionicons
                    name={categoryIcons[category] ?? 'pricetag-outline'}
                    size={19}
                    color={theme.colors.primary}
                  />
                </View>
                <View style={styles.categoryCopy}>
                  <Text style={[styles.categoryName, { color: theme.colors.text }]}>
                    {category}
                  </Text>
                  <Text style={[styles.categoryCount, { color: theme.colors.textSecondary }]}>
                    {count} {count === 1 ? 'note' : 'notes'}
                  </Text>
                </View>
                <Ionicons
                  name={isSelected ? 'chevron-down' : 'chevron-forward'}
                  size={18}
                  color={theme.colors.textSecondary}
                />
              </Pressable>
            );
          })}
        </View>

        {selectedCategory ? (
          <View style={styles.filteredSection}>
            <Text style={[styles.filteredTitle, { color: theme.colors.text }]}>
              {selectedCategory} notes
            </Text>
            {filteredNotes.length > 0 ? (
              <View style={styles.noteList}>
                {filteredNotes.map(note => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    onPress={() =>
                      navigation.navigate('NoteEditor', { noteId: note.id })
                    }
                  />
                ))}
              </View>
            ) : (
              <View
                style={[
                  styles.noNotes,
                  { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                ]}
              >
                <Text style={[styles.noNotesText, { color: theme.colors.textSecondary }]}>
                  Notes in this category will appear here.
                </Text>
              </View>
            )}
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add a custom category"
          onPress={() => {
            clearError();
            setCategoryModalVisible(true);
          }}
          style={({ pressed }) => [
            styles.addCategoryButton,
            {
              backgroundColor: theme.colors.accentSoft,
              borderColor: theme.colors.primary,
            },
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="add-circle-outline" size={20} color={theme.colors.primary} />
          <Text style={[styles.addCategoryText, { color: theme.colors.primary }]}>
            Add Category
          </Text>
        </Pressable>
      </ScrollView>

      <Modal
        animationType="fade"
        transparent
        visible={categoryModalVisible}
        onRequestClose={() => {
          setCategoryModalVisible(false);
          setCategoryName('');
          clearError();
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close add category dialog"
            onPress={() => {
              setCategoryModalVisible(false);
              setCategoryName('');
              clearError();
            }}
            style={StyleSheet.absoluteFill}
          />
          <ScrollView
            contentContainerStyle={styles.modalScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Add a category
              </Text>
              <Text style={[styles.modalDescription, { color: theme.colors.textSecondary }]}>
                Create a space that fits the way you organize your notes.
              </Text>
              <AppInput
                accessibilityLabel="Category name"
                autoCapitalize="words"
                maxLength={40}
                onChangeText={setCategoryName}
                onSubmitEditing={() => void handleAddCategory()}
                placeholder="Category name"
                returnKeyType="done"
                value={categoryName}
              />
              <StatusMessage message={error} />
              <AppButton
                title="Save category"
                onPress={() => void handleAddCategory()}
                loading={saving}
                disabled={!categoryName.trim()}
                style={styles.modalSaveButton}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: saving }}
                disabled={saving}
                onPress={() => {
                  setCategoryModalVisible(false);
                  setCategoryName('');
                  clearError();
                }}
                style={styles.modalCancelButton}
              >
                <Text style={[styles.modalCancelText, { color: theme.colors.textSecondary }]}>
                  Cancel
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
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
    paddingBottom: 30,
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
  categoryList: {
    gap: 10,
    marginTop: 25,
  },
  addCategoryButton: {
    minHeight: 54,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 17,
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  addCategoryText: {
    fontSize: 14,
    fontWeight: '700',
  },
  loading: {
    marginTop: 16,
  },
  categoryCard: {
    minHeight: 75,
    borderWidth: 1,
    borderRadius: 19,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 13,
  },
  pressed: {
    opacity: 0.8,
  },
  categoryIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryCopy: {
    flex: 1,
  },
  categoryName: {
    fontSize: 15,
    fontWeight: '700',
  },
  categoryCount: {
    fontSize: 12,
    marginTop: 4,
  },
  filteredSection: {
    marginTop: 27,
  },
  filteredTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 13,
  },
  noteList: {
    gap: 12,
  },
  noNotes: {
    borderWidth: 1,
    borderRadius: 17,
    padding: 18,
  },
  noNotesText: {
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: '#00000066',
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    borderWidth: 1,
    borderRadius: 22,
    padding: 20,
    gap: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  modalDescription: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 2,
  },
  modalSaveButton: {
    marginTop: 3,
  },
  modalCancelButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
