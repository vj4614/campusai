import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { authApi, profileApi } from '../services/api';

// ─── Types ───────────────────────────────────────────────────
export interface User {
  id: string;
  email: string;
  full_name?: string;
  onboarding_complete: boolean;
  current_semester?: number;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  short_name: string;
  color: string;
  credits?: number;
  slot_info?: string;
  file_count: number;
  semester: number;
}

export interface FileRecord {
  id: string;
  display_name: string;
  subject_code?: string;
  file_type: string;
  summary?: string;
  mime_type?: string;
  storage_path: string;
  confidence: number;
  needs_review: boolean;
  created_at: string;
}

export interface Deadline {
  id: string;
  label: string;
  due_date: string;
  due_time?: string;
  subject_code?: string;
  is_completed: boolean;
  is_manual: boolean;
  file_id?: string;
}

// ─── Auth Store ───────────────────────────────────────────────
interface AuthStore {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, full_name: string, college?: string) => Promise<void>;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  loadUser: async () => {
    try {
      const token = await SecureStore.getItemAsync('access_token');
      if (!token) {
        set({ isLoading: false, isAuthenticated: false });
        return;
      }
      const { data } = await profileApi.me();
      set({
        user: {
          id: data.id,
          email: data.email,
          full_name: data.full_name,
          onboarding_complete: data.onboarding_complete,
          current_semester: data.current_semester,
        },
        isAuthenticated: true,
        isLoading: false,
      });
    } catch {
      await SecureStore.deleteItemAsync('access_token');
      set({ isLoading: false, isAuthenticated: false });
    }
  },

  login: async (email, password) => {
    const { data } = await authApi.login(email, password);
    await SecureStore.setItemAsync('access_token', data.access_token);
    await SecureStore.setItemAsync('refresh_token', data.refresh_token);
    set({
      user: {
        id: data.user_id,
        email: data.email,
        full_name: data.full_name,
        onboarding_complete: data.onboarding_complete,
      },
      isAuthenticated: true,
    });
  },

  register: async (email, password, full_name, college) => {
    const { data } = await authApi.register(email, password, full_name, college);
    await SecureStore.setItemAsync('access_token', data.access_token);
    await SecureStore.setItemAsync('refresh_token', data.refresh_token);
    set({
      user: {
        id: data.user_id,
        email: data.email,
        full_name: data.full_name,
        onboarding_complete: false,
      },
      isAuthenticated: true,
    });
  },

  logout: async () => {
    try { await authApi.logout(); } catch {}
    await SecureStore.deleteItemAsync('access_token');
    await SecureStore.deleteItemAsync('refresh_token');
    set({ user: null, isAuthenticated: false });
  },

  setUser: (user) => set({ user }),
}));

// ─── App Data Store ───────────────────────────────────────────
interface AppStore {
  subjects: Subject[];
  recentFiles: FileRecord[];
  upcomingDeadlines: Deadline[];
  totalFiles: number;
  reviewCount: number;

  setSubjects: (s: Subject[]) => void;
  setDashboardData: (data: any) => void;
  updateSubject: (id: string, data: Partial<Subject>) => void;
  addSubjects: (subjects: Subject[]) => void;
}

export const useAppStore = create<AppStore>((set) => ({
  subjects: [],
  recentFiles: [],
  upcomingDeadlines: [],
  totalFiles: 0,
  reviewCount: 0,

  setSubjects: (subjects) => set({ subjects }),

  setDashboardData: (data) => set({
    subjects: data.subjects || [],
    recentFiles: data.recent_files || [],
    upcomingDeadlines: data.upcoming_deadlines || [],
    totalFiles: data.total_files || 0,
    reviewCount: data.review_needed || 0,
  }),

  updateSubject: (id, data) => set((state) => ({
    subjects: state.subjects.map((s) => (s.id === id ? { ...s, ...data } : s)),
  })),

  addSubjects: (subjects) => set((state) => ({
    subjects: [...state.subjects, ...subjects],
  })),
}));
