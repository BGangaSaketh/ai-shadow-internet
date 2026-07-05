import { create } from "zustand";
import { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  organization_name: string;
  role: "SOC Analyst" | "Security Engineer" | "CISO" | "Threat Researcher" | "Administrator" | "Security Administrator" | "Executive";
}

interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  setProfile: (profile: UserProfile | null) => void;
  fetchProfile: (user: User) => Promise<UserProfile>;
  initialize: () => void;
  signOut: () => Promise<void>;
  loginAsDemo: (role: UserProfile["role"]) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  loading: true,
  setUser: (user) => set({ user, loading: false }),
  setProfile: (profile) => set({ profile }),
  
  fetchProfile: async (user: User): Promise<UserProfile> => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (error || !data) {
        console.warn("Could not fetch profile from DB, falling back to metadata:", error?.message);
        return {
          id: user.id,
          full_name: user.user_metadata?.full_name || "Unknown Operator",
          email: user.email || "",
          organization_name: user.user_metadata?.organization_name || "Unknown Org",
          role: user.user_metadata?.role || "SOC Analyst",
        } as UserProfile;
      }

      return data as UserProfile;
    } catch (err) {
      console.error("Error in fetchProfile:", err);
      return {
        id: user.id,
        full_name: user.user_metadata?.full_name || "Unknown Operator",
        email: user.email || "",
        organization_name: user.user_metadata?.organization_name || "Unknown Org",
        role: user.user_metadata?.role || "SOC Analyst",
      } as UserProfile;
    }
  },

  initialize: async () => {
    // Check for active demo session first
    const demoRole = sessionStorage.getItem("demo_role") as UserProfile["role"];
    if (demoRole) {
      const demoUser = {
        id: `demo-${demoRole.toLowerCase().replace(/\s+/g, '-')}`,
        email: `demo.${demoRole.toLowerCase().replace(/\s+/g, '')}@aishadow.net`,
        user_metadata: { full_name: "Demo Operator", role: demoRole, organization_name: "Cyber-Hack Demo" },
      } as unknown as User;
      
      const currentProfile = {
        id: demoUser.id,
        full_name: "Demo Operator",
        email: demoUser.email || "",
        organization_name: "Cyber-Hack Demo",
        role: demoRole,
      } as UserProfile;
      
      set({ user: demoUser, profile: currentProfile, loading: false });
      return;
    }

    // Check active sessions and sets the user
    const { data: { session } } = await supabase.auth.getSession();
    const currentUser = session?.user ?? null;
    
    if (currentUser) {
      const currentProfile = await get().fetchProfile(currentUser);
      set({ user: currentUser, profile: currentProfile, loading: false });
    } else {
      set({ user: null, profile: null, loading: false });
    }

    // Listen for changes on auth state (logged in, signed out, etc.)
    supabase.auth.onAuthStateChange(async (_event, session) => {
      const user = session?.user ?? null;
      if (user) {
        set({ user, loading: true });
        const profile = await get().fetchProfile(user);
        set({ user, profile, loading: false });
      } else {
        set({ user: null, profile: null, loading: false });
      }
    });
  },

  signOut: async () => {
    sessionStorage.removeItem("demo_role");
    await supabase.auth.signOut();
    set({ user: null, profile: null });
  },

  loginAsDemo: (role) => {
    sessionStorage.setItem("demo_role", role);
    const demoUser = {
      id: `demo-${role.toLowerCase().replace(/\s+/g, '-')}`,
      email: `demo.${role.toLowerCase().replace(/\s+/g, '')}@aishadow.net`,
      user_metadata: { full_name: "Demo Operator", role, organization_name: "Cyber-Hack Demo" },
    } as unknown as User;
    
    const demoProfile = {
      id: demoUser.id,
      full_name: "Demo Operator",
      email: demoUser.email || "",
      organization_name: "Cyber-Hack Demo",
      role: role as UserProfile["role"],
    };
    
    set({ user: demoUser, profile: demoProfile, loading: false });
  },
}));
