import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useNavigation,
  type NavigationProp,
} from '@react-navigation/native';

import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import NoteCard from '../components/NoteCard';
import StatusMessage from '../components/StatusMessage';
import { useNotes } from '../context/NotesContext';
import { useTheme } from '../context/ThemeContext';
import type { RootStackParamList } from '../types/navigation';

function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeScreen() {
  const { theme } = useTheme();
  const { notes, togglePinned, loading, error } = useNotes();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [search, setSearch] = useState('');
  const normalizedSearch = search.trim().toLowerCase();

  const visibleNotes = useMemo(
    () =>
      [...notes]
        .sort((first, second) =>
          second.updatedAt.localeCompare(first.updatedAt),
        )
        .filter(note =>
          `${note.title} ${note.content} ${note.category}`
            .toLowerCase()
            .includes(normalizedSearch),
        ),
    [notes, normalizedSearch],
  );
  const pinnedNotes = visibleNotes.filter(note => note.isPinned);
  const recentNotes = visibleNotes.filter(note => !note.isPinned);

  const openEditor = (noteId?: string) => {
    navigation.navigate('NoteEditor', noteId ? { noteId } : undefined);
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
        <View style={styles.brandRow}>
          <View style={styles.brand}>
            <View style={[styles.brandMark, { backgroundColor: theme.colors.primaryStrong }]}>
              <Ionicons name="document-text" size={18} color="#FFFFFF" />
            </View>
            <Text style={[styles.brandName, { color: theme.colors.text }]}>
              Notely
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Create a note"
            onPress={() => openEditor()}
            style={({ pressed }) => [
              styles.createButton,
              { backgroundColor: theme.colors.accentSoft },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="add" size={24} color={theme.colors.primary} />
          </Pressable>
        </View>

        <View style={styles.greetingBlock}>
          <Text style={[styles.greeting, { color: theme.colors.textSecondary }]}>
            {getGreeting()}
          </Text>
          <Text style={[styles.heading, { color: theme.colors.text }]}>
            Make space for{'\n'}your next idea.
          </Text>
        </View>

        <AppInput
          accessibilityLabel="Search notes"
          icon={
            <Ionicons
              name="search-outline"
              size={19}
              color={theme.colors.textSecondary}
              style={styles.searchIcon}
            />
          }
          onChangeText={setSearch}
          placeholder="Search your notes"
          rightAccessory={
            search ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                hitSlop={4}
                onPress={() => setSearch('')}
                style={styles.clearSearchButton}
              >
                <Ionicons
                  name="close-circle"
                  size={19}
                  color={theme.colors.textSecondary}
                />
              </Pressable>
            ) : null
          }
          returnKeyType="search"
          value={search}
        />

        <StatusMessage message={error} />

        <View style={[styles.promptCard, { backgroundColor: theme.colors.primaryStrong }]}>
          <View style={styles.promptCopy}>
            <Text style={styles.promptEyebrow}>A FRESH PAGE</Text>
            <Text style={styles.promptTitle}>Capture what’s on your mind.</Text>
            <Text style={styles.promptDescription}>
              Keep your thoughts clear, one note at a time.
            </Text>
          </View>
          <View style={styles.promptIcon}>
            <Ionicons name="sparkles-outline" size={25} color="#FFFFFF" />
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Pinned
            </Text>
            <Text style={[styles.sectionCaption, { color: theme.colors.textSecondary }]}>
              Keep the important things close
            </Text>
          </View>
          {loading ? (
            <ActivityIndicator
              color={theme.colors.primary}
              style={styles.loadingIndicator}
            />
          ) : pinnedNotes.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="See all pinned notes"
              onPress={() => navigation.navigate('MainTabs', { screen: 'Pinned' })}
              hitSlop={8}
              style={styles.seeAllButton}
            >
              <Text style={[styles.seeAll, { color: theme.colors.primary }]}>
                See all
              </Text>
            </Pressable>
          ) : null}
        </View>

        {pinnedNotes.length > 0 ? (
          <ScrollView
            horizontal
            contentContainerStyle={styles.horizontalNotes}
            showsHorizontalScrollIndicator={false}
          >
            {pinnedNotes.map(note => (
              <NoteCard
                key={note.id}
                note={note}
                onPress={() => openEditor(note.id)}
                onTogglePin={() => togglePinned(note.id)}
                style={styles.pinnedCard}
              />
            ))}
          </ScrollView>
        ) : (
          <View style={[styles.inlineEmpty, { borderColor: theme.colors.border }]}>
            <Ionicons name="pin-outline" size={17} color={theme.colors.textSecondary} />
            <Text style={[styles.inlineEmptyText, { color: theme.colors.textSecondary }]}>
              Pin a note to keep it close at hand.
            </Text>
          </View>
        )}

        <View style={[styles.sectionHeader, styles.recentHeader]}>
          <View>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Recent notes
            </Text>
            <Text style={[styles.sectionCaption, { color: theme.colors.textSecondary }]}>
              Your latest thoughts
            </Text>
          </View>
          <Text style={[styles.noteCount, { color: theme.colors.textSecondary }]}>
            {visibleNotes.length} {visibleNotes.length === 1 ? 'note' : 'notes'}
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator
            color={theme.colors.primary}
            style={styles.loadingIndicator}
          />
        ) : recentNotes.length > 0 ? (
          <View style={styles.recentList}>
            {recentNotes.map(note => (
              <NoteCard
                key={note.id}
                note={note}
                onPress={() => openEditor(note.id)}
                onTogglePin={() => togglePinned(note.id)}
              />
            ))}
          </View>
        ) : (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <View style={[styles.emptyIcon, { backgroundColor: theme.colors.accentSoft }]}>
              <Ionicons
                name={normalizedSearch ? 'search-outline' : 'create-outline'}
                size={23}
                color={theme.colors.primary}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
              {normalizedSearch ? 'No matching notes' : 'Your page is yours.'}
            </Text>
            <Text style={[styles.emptyDescription, { color: theme.colors.textSecondary }]}>
              {normalizedSearch
                ? 'Try another search or start a new note.'
                : 'Start with a thought, a plan, or anything you want to remember.'}
            </Text>
            {!normalizedSearch ? (
              <AppButton
                title="Write your first note"
                onPress={() => openEditor()}
                style={styles.emptyButton}
              />
            ) : null}
          </View>
        )}
      </ScrollView>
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
    paddingTop: 10,
    paddingBottom: 30,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 27,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMark: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  brandName: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  createButton: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
  greetingBlock: {
    marginBottom: 20,
  },
  greeting: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 7,
  },
  heading: {
    fontSize: 31,
    fontWeight: '800',
    lineHeight: 37,
    letterSpacing: -0.8,
  },
  searchIcon: {
    marginRight: 10,
  },
  clearSearchButton: {
    width: 36,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptCard: {
    marginTop: 19,
    marginBottom: 30,
    padding: 20,
    borderRadius: 24,
    minHeight: 155,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  promptCopy: {
    flex: 1,
    alignItems: 'flex-start',
    paddingRight: 48,
  },
  promptEyebrow: {
    color: '#E1D9FF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
    marginBottom: 10,
  },
  promptTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 25,
    letterSpacing: -0.3,
  },
  promptDescription: {
    color: '#E1D9FF',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },
  promptIcon: {
    position: 'absolute',
    right: -15,
    top: 24,
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: '#FFFFFF20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  sectionCaption: {
    fontSize: 12,
    marginTop: 4,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '700',
  },
  seeAllButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  horizontalNotes: {
    paddingBottom: 4,
  },
  pinnedCard: {
    width: 255,
    marginRight: 12,
  },
  inlineEmpty: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 16,
    minHeight: 52,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  inlineEmptyText: {
    fontSize: 12,
  },
  recentHeader: {
    marginTop: 29,
  },
  noteCount: {
    fontSize: 12,
    fontWeight: '500',
  },
  recentList: {
    gap: 12,
  },
  loadingIndicator: {
    paddingVertical: 22,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 22,
    alignItems: 'center',
    marginTop: 2,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  emptyDescription: {
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
    maxWidth: 290,
  },
  emptyButton: {
    minHeight: 46,
    borderRadius: 13,
    marginTop: 17,
    alignSelf: 'stretch',
  },
});
