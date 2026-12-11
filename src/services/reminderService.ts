import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import type { Note } from '../types/note';

const REMINDERS_STORAGE_KEY = '@notely/scheduled-reminders-v1';

type ReminderRecord = {
  notificationId: string;
  reminderAt: string;
};

type ReminderRecords = Record<string, ReminderRecord>;
type ScheduledNotification =
  Awaited<ReturnType<typeof Notifications.getAllScheduledNotificationsAsync>>[number];

let reconciliationQueue = Promise.resolve();

function isReminderRecord(value: unknown): value is ReminderRecord {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  return (
    'notificationId' in value &&
    typeof value.notificationId === 'string' &&
    'reminderAt' in value &&
    typeof value.reminderAt === 'string'
  );
}

function parseReminderRecords(value: string | null): ReminderRecords {
  if (value === null) {
    return {};
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error('Saved reminders could not be read. Clear app storage and try again.');
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Saved reminders have an invalid format.');
  }

  const records: ReminderRecords = {};
  for (const [noteId, record] of Object.entries(parsed)) {
    if (!isReminderRecord(record)) {
      throw new Error('Saved reminders have an invalid format.');
    }

    records[noteId] = record;
  }
  return records;
}

function getNoteId(notification: ScheduledNotification) {
  const value = notification.content.data?.noteId;
  return typeof value === 'string' ? value : null;
}

function getReminderAt(notification: ScheduledNotification) {
  const value = notification.content.data?.reminderAt;
  return typeof value === 'string' ? value : null;
}

async function cancelNotifications(
  notifications: ScheduledNotification[],
  notificationIds: Set<string>,
) {
  const ids = new Set(
    notifications
      .filter(notification => notificationIds.has(notification.identifier))
      .map(notification => notification.identifier),
  );

  await Promise.all(
    [...ids].map(identifier =>
      Notifications.cancelScheduledNotificationAsync(identifier),
    ),
  );
}

async function reconcileReminders(notes: Note[]) {
  if (Platform.OS === 'web') {
    return;
  }

  const [storedValue, scheduled] = await Promise.all([
    AsyncStorage.getItem(REMINDERS_STORAGE_KEY),
    Notifications.getAllScheduledNotificationsAsync(),
  ]);
  const previousRecords = parseReminderRecords(storedValue);
  const nextRecords: ReminderRecords = {};
  const notesById = new Map(notes.map(note => [note.id, note]));
  const notificationsToCancel = new Set<string>();

  for (const notification of scheduled) {
    const noteId = getNoteId(notification);
    if (!noteId) {
      continue;
    }
    if (!notesById.has(noteId)) {
      notificationsToCancel.add(notification.identifier);
      continue;
    }

    const note = notesById.get(noteId);
    if (!note?.reminderEnabled || !note.reminderAt) {
      notificationsToCancel.add(notification.identifier);
    }
  }

  for (const note of notes) {
    const previousRecord = previousRecords[note.id];
    if (!note.reminderEnabled || !note.reminderAt) {
      if (previousRecord) {
        notificationsToCancel.add(previousRecord.notificationId);
      }
      continue;
    }

    const reminderDate = new Date(note.reminderAt);
    if (!Number.isFinite(reminderDate.getTime())) {
      if (previousRecord) {
        notificationsToCancel.add(previousRecord.notificationId);
      }
      for (const notification of scheduled) {
        if (getNoteId(notification) === note.id) {
          notificationsToCancel.add(notification.identifier);
        }
      }
      await cancelNotifications(scheduled, notificationsToCancel);
      throw new Error(`The reminder date for "${note.title}" is invalid.`);
    }
    if (reminderDate.getTime() <= Date.now()) {
      if (previousRecord) {
        notificationsToCancel.add(previousRecord.notificationId);
      }
      for (const notification of scheduled) {
        if (getNoteId(notification) === note.id) {
          notificationsToCancel.add(notification.identifier);
        }
      }
      continue;
    }

    const noteNotifications = scheduled.filter(
      notification => getNoteId(notification) === note.id,
    );
    const existing = noteNotifications.find(
      notification =>
        notification.identifier === previousRecord?.notificationId &&
        previousRecord.reminderAt === note.reminderAt,
    ) ??
      noteNotifications.find(
        notification => getReminderAt(notification) === note.reminderAt,
      );

    for (const notification of noteNotifications) {
      if (notification.identifier !== existing?.identifier) {
        notificationsToCancel.add(notification.identifier);
      }
    }

    if (existing) {
      nextRecords[note.id] = {
        notificationId: existing.identifier,
        reminderAt: note.reminderAt,
      };
      continue;
    }

    if (previousRecord) {
      notificationsToCancel.add(previousRecord.notificationId);
    }

    nextRecords[note.id] = {
      notificationId: '',
      reminderAt: note.reminderAt,
    };
  }

  await cancelNotifications(scheduled, notificationsToCancel);

  for (const note of notes) {
    const record = nextRecords[note.id];
    if (!record || record.notificationId || !note.reminderAt) {
      continue;
    }

    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) {
      throw new Error(
        'Notifications are disabled. Allow them in Settings to schedule this reminder.',
      );
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'A note to revisit',
        body: note.title,
        data: { noteId: note.id, reminderAt: note.reminderAt },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(note.reminderAt),
      },
    });

    record.notificationId = notificationId;
  }

  if (JSON.stringify(previousRecords) !== JSON.stringify(nextRecords)) {
    await AsyncStorage.setItem(
      REMINDERS_STORAGE_KEY,
      JSON.stringify(nextRecords),
    );
  }
}

export function reconcileNoteReminders(notes: Note[]) {
  const operation = reconciliationQueue.then(() => reconcileReminders(notes));
  reconciliationQueue = operation.catch(() => undefined);
  return operation;
}

export async function requestReminderPermission() {
  if (Platform.OS === 'web') {
    return false;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Notely reminders',
      importance: AndroidImportance.DEFAULT,
    });
  }

  const currentPermission = await Notifications.getPermissionsAsync();
  if (currentPermission.granted) {
    return true;
  }

  const requestedPermission = await Notifications.requestPermissionsAsync();
  return requestedPermission.granted;
}
