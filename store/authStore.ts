import { create } from 'zustand';
import { Session, User } from '@supabase/supabase-js';
import { Member } from '../types';
import { supabase } from '../lib/supabase';

interface AuthState {
  session: Session | null;
  user: User | null;
  member: Member | null;
  isLoading: boolean;
  setSession: (session: Session | null) => void;
  setMember: (member: Member | null) => void;
  fetchMember: (userId: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  member: null,
  isLoading: false,

  setSession: (session) => {
    set({ session, user: session?.user ?? null });
  },

  setMember: (member) => {
    set({ member });
  },

  fetchMember: async (userId: string) => {
    set({ isLoading: true });
    const { data, error } = await supabase
      .from('members')
      .select('*')
      .eq('id', userId)
      .single();

    if (!error && data) {
      set({ member: data as Member });
    }
    set({ isLoading: false });
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, user: null, member: null });
  },
}));
