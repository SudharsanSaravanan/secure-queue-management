import { useState, useEffect, createContext, useContext, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type AppRole = "admin" | "staff" | "student";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  role: AppRole | null;
  loading: boolean;
  mfaRequired: boolean;
  mfaVerified: boolean;
  pendingOTP: string | null;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null; requiresMFA: boolean }>;
  verifyOTP: (otp: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaVerified, setMfaVerified] = useState(false);
  const [pendingOTP, setPendingOTP] = useState<string | null>(null);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          // Defer role fetch to avoid deadlock
          setTimeout(() => {
            fetchUserRole(session.user.id);
          }, 0);
        } else {
          setRole(null);
          setMfaVerified(false);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        fetchUserRole(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserRole = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .single();

      if (error) throw error;
      setRole(data?.role as AppRole);
    } catch (error) {
      console.error("Error fetching user role:", error);
      setRole("student"); // Default to student
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      const redirectUrl = `${window.location.origin}/`;
      
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) throw error;
      
      toast.success("Account created successfully!");
      return { error: null };
    } catch (error: any) {
      toast.error(error.message || "Failed to create account");
      return { error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // Generate OTP for MFA simulation
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      setPendingOTP(otp);
      setMfaRequired(true);
      setMfaVerified(false);

      // Store OTP in database
      if (data.user) {
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + 5);

        await supabase.from("user_otps").insert({
          user_id: data.user.id,
          otp_code: otp,
          expires_at: expiresAt.toISOString(),
        });
      }

      toast.info(`MFA Required. Your OTP code is: ${otp}`, {
        duration: 10000,
        description: "In production, this would be sent via email.",
      });

      return { error: null, requiresMFA: true };
    } catch (error: any) {
      toast.error(error.message || "Failed to sign in");
      return { error, requiresMFA: false };
    }
  };

  const verifyOTP = async (otp: string) => {
    try {
      if (!user) throw new Error("No user session");

      const { data, error } = await supabase
        .from("user_otps")
        .select("*")
        .eq("user_id", user.id)
        .eq("otp_code", otp)
        .eq("used", false)
        .gte("expires_at", new Date().toISOString())
        .single();

      if (error || !data) {
        throw new Error("Invalid or expired OTP code");
      }

      // Mark OTP as used
      await supabase
        .from("user_otps")
        .update({ used: true })
        .eq("id", data.id);

      setMfaVerified(true);
      setMfaRequired(false);
      setPendingOTP(null);

      toast.success("MFA verification successful!");
      return { error: null };
    } catch (error: any) {
      toast.error(error.message || "OTP verification failed");
      return { error };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setRole(null);
    setMfaRequired(false);
    setMfaVerified(false);
    setPendingOTP(null);
    toast.info("Signed out successfully");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        role,
        loading,
        mfaRequired,
        mfaVerified,
        pendingOTP,
        signUp,
        signIn,
        verifyOTP,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
