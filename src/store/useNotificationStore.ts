import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const READ_IDS_KEY = '@palmastec:read_notification_ids';
const DISMISSED_IDS_KEY = '@palmastec:dismissed_notification_ids';

interface NotificationState {
  readIds: string[];
  dismissedIds: string[];
  hydrate: () => Promise<void>;
  markAsRead: (id: string) => void;
  markAllAsRead: (ids: string[]) => void;
  dismiss: (id: string) => void;
  clearAll: (ids: string[]) => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  readIds: [],
  dismissedIds: [],

  hydrate: async () => {
    try {
      const [readRaw, dismissedRaw] = await Promise.all([
        AsyncStorage.getItem(READ_IDS_KEY),
        AsyncStorage.getItem(DISMISSED_IDS_KEY),
      ]);
      set({
        readIds: readRaw ? JSON.parse(readRaw) : [],
        dismissedIds: dismissedRaw ? JSON.parse(dismissedRaw) : [],
      });
    } catch {
      // Ignora erro de leitura
    }
  },

  markAsRead: (id) => {
    const current = get().readIds;
    if (current.includes(id)) return;
    const next = [...current, id];
    set({ readIds: next });
    AsyncStorage.setItem(READ_IDS_KEY, JSON.stringify(next)).catch(() => {});
  },

  markAllAsRead: (ids) => {
    const next = Array.from(new Set([...get().readIds, ...ids]));
    set({ readIds: next });
    AsyncStorage.setItem(READ_IDS_KEY, JSON.stringify(next)).catch(() => {});
  },

  dismiss: (id) => {
    const current = get().dismissedIds;
    if (current.includes(id)) return;
    const next = [...current, id];
    set({ dismissedIds: next });
    AsyncStorage.setItem(DISMISSED_IDS_KEY, JSON.stringify(next)).catch(() => {});
  },

  clearAll: (ids) => {
    const next = Array.from(new Set([...get().dismissedIds, ...ids]));
    set({ dismissedIds: next });
    AsyncStorage.setItem(DISMISSED_IDS_KEY, JSON.stringify(next)).catch(() => {});
  },
}));
