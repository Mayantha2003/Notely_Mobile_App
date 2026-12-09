import React from 'react';
import {
  ActivityIndicator,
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
import StatusMessage from '../components/StatusMessage';
import { useNotes } from '../context/NotesContext';
import { useTheme } from '../context/ThemeContext';
import type { RootStackParamList } from '../types/navigation';

export default function PinnedScreen() {
  const { theme } = useTheme();
  const { notes, togglePinned, loading, error } = useNotes();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const pinnedNotes = notes
    .filter(note => note.isPinned)
    .sort((first, second) => second.updatedAt.localeCompare(first.updatedAt));

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.eyebrow, { color: theme.colors.primary }]}>
          QUICK ACCESS
        </Text>
        <Text style={[styles.title, { color: theme.colors.text }]}>Pinned</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          The notes you want to keep within reach.
        </Text>

        <StatusMessage message={error} />

        {loading ? (
          <ActivityIndicator color={theme.colors.primary} style={styles.loading} />
        ) : pinnedNotes.length > 0 ? (
          <View style={styles.noteList}>
            {pinnedNotes.map(note => (
              <NoteCard
                key={note.id}
                note={note}
                onPress={() =>
                  navigation.navigate('NoteEditor', { noteId: note.id })
                }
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
              <Ionicons name="pin-outline" size={22} color={theme.colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
              Nothing pinned yet
            </Text>
            <Text style={[styles.emptyDescription, { color: theme.colors.textSecondary }]}>
              Pin a note from Home to bring it back here whenever you need it.
            </Text>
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
  noteList: {
    gap: 12,
    marginTop: 26,
  },
  loading: {
    marginTop: 27,
  },
  emptyCard: {
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 22,
    padding: 24,
    marginTop: 26,
  },
  emptyIcon: {
    width: 50,
    height: 50,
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
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 290,
  },
});
