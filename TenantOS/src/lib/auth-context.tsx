
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { clearSignupStep1Draft } from "@/lib/organization-details";

type AuthContextType = {
  user: User | null;
  session: Session | null;
  loading: boolean;

  signUp: (
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    phone?: string
  ) => Promise<void>;

  signIn: (email: string, password: string) => Promise<void>;

  sendLoginOtp: (email: string) => Promise<void>;

  verifyLoginOtp: (email: string, token: string) => Promise<void>;

  signOut: () => Promise<void>;

  resetPassword: (email: string) => Promise<void>;

  updatePassword: (password: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setSession(session);
        setLoading(false);
      }
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        console.error(error.message);
      }

      setSession(data.session);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const value: AuthContextType = {
    user: session?.user ?? null,
    session,
    loading,

    signUp: async (email, password, firstName, lastName, phone) => {
      const cleanPhone = phone?.trim() || "";
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
            full_name: `${firstName} ${lastName}`,
            ...(cleanPhone ? { phone: cleanPhone } : {}),
          },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });

      if (error) throw error;
    },

    signIn: async (email, password) => {
      const { error } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });

      if (error) throw error;
    },

    sendLoginOtp: async (email) => {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });

      if (error) throw error;
    },

    verifyLoginOtp: async (email, token) => {
      const { error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: "email",
      });

      if (error) throw error;
    },

    signOut: async () => {
      clearSignupStep1Draft();
      const { error } = await supabase.auth.signOut();

      if (error) throw error;
    },

    resetPassword: async (email) => {
      const { error } =
        await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });

      if (error) throw error;
    },

    updatePassword: async (password) => {
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) throw error;
    },
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
