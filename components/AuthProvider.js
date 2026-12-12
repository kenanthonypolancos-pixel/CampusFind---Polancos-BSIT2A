"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const AuthContext = createContext({
  user: null,
  profile: null,
  loading: true,
  refreshProfile: async () => {}
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    const loadProfile = async (currentUser) => {
      if (!currentUser) {
        if (active) setProfile(null);
        return;
      }
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, role")
        .eq("id", currentUser.id)
        .maybeSingle();
      if (!active) return;
      if (error) console.error("Could not load profile:", error.message);
      setProfile(data || null);
    };

    supabase.auth.getSession().then(async ({ data, error }) => {
      if (!active) return;
      if (error) console.error("Could not restore session:", error.message);
      const currentUser = data.session?.user || null;
      setUser(currentUser);
      await loadProfile(currentUser);
      if (active) setLoading(false);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user || null;
      setUser(currentUser);
      if (!currentUser) setProfile(null);
      else {
        setTimeout(() => {
          loadProfile(currentUser);
        }, 0);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = async () => {
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("id", user.id)
      .maybeSingle();
    if (error) throw error;
    setProfile(data || null);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
