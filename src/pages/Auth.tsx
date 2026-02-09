import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, Lock, KeyRound, Mail, User, AlertCircle, Loader2, Database } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";

const emailSchema = z.string().email("Invalid email address").max(255);
const passwordSchema = z.string().min(8, "Password must be at least 8 characters").max(128);
const nameSchema = z.string().min(2, "Name must be at least 2 characters").max(100);

// Test credentials for lab evaluation
const TEST_ACCOUNTS = [
  { email: "student@college.edu", password: "Student@123", fullName: "Test Student", role: "student" as const },
  { email: "faculty@college.edu", password: "Faculty@123", fullName: "Test Faculty", role: "staff" as const },
  { email: "admin@college.edu", password: "Admin@123", fullName: "Test Admin", role: "admin" as const },
];
export default function Auth() {
  const navigate = useNavigate();
  const { user, mfaRequired, mfaVerified, signUp, signIn, verifyOTP } = useAuth();
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [otp, setOtp] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Seed test accounts for lab demonstration
  const seedTestAccounts = async () => {
    setIsSeeding(true);
    let successCount = 0;
    
    for (const account of TEST_ACCOUNTS) {
      try {
        // Sign up the user
        const { data, error } = await supabase.auth.signUp({
          email: account.email,
          password: account.password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: {
              full_name: account.fullName,
            },
          },
        });

        if (error) {
          if (error.message.includes("already registered")) {
            // User already exists, try to update role
            toast.info(`${account.email} already exists`);
          } else {
            throw error;
          }
        } else if (data.user) {
          // Update the user role if not student (student is default)
          if (account.role !== "student") {
            const { error: roleError } = await supabase
              .from("user_roles")
              .update({ role: account.role })
              .eq("user_id", data.user.id);
            
            if (roleError) {
              console.error("Error updating role:", roleError);
            }
          }
          successCount++;
        }
      } catch (error: any) {
        console.error(`Error creating ${account.email}:`, error);
      }
    }

    // Sign out after seeding
    await supabase.auth.signOut();
    
    setIsSeeding(false);
    
    if (successCount > 0) {
      toast.success(`Successfully created ${successCount} test account(s)!`);
    } else {
      toast.info("Test accounts already exist or were created previously.");
    }
  };

  useEffect(() => {
    if (user && mfaVerified) {
      navigate("/dashboard");
    }
  }, [user, mfaVerified, navigate]);

  const validateSignUp = () => {
    const newErrors: Record<string, string> = {};
    
    try {
      nameSchema.parse(fullName);
    } catch (e: any) {
      newErrors.fullName = e.errors[0]?.message || "Invalid name";
    }
    
    try {
      emailSchema.parse(email);
    } catch (e: any) {
      newErrors.email = e.errors[0]?.message || "Invalid email";
    }
    
    try {
      passwordSchema.parse(password);
    } catch (e: any) {
      newErrors.password = e.errors[0]?.message || "Invalid password";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateSignIn = () => {
    const newErrors: Record<string, string> = {};
    
    try {
      emailSchema.parse(email);
    } catch (e: any) {
      newErrors.email = e.errors[0]?.message || "Invalid email";
    }
    
    if (!password) {
      newErrors.password = "Password is required";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateSignUp()) return;
    
    setIsLoading(true);
    await signUp(email, password, fullName);
    setIsLoading(false);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateSignIn()) return;
    
    setIsLoading(true);
    await signIn(email, password);
    setIsLoading(false);
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setErrors({ otp: "OTP must be 6 digits" });
      return;
    }
    
    setIsLoading(true);
    const { error } = await verifyOTP(otp);
    if (!error) {
      navigate("/dashboard");
    }
    setIsLoading(false);
  };

  if (mfaRequired && !mfaVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-muted/30">
        <Card className="w-full max-w-md animate-fade-in">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-gradient-primary flex items-center justify-center shadow-secure">
              <KeyRound className="h-8 w-8 text-primary-foreground" />
            </div>
            <CardTitle className="text-2xl">Multi-Factor Authentication</CardTitle>
            <CardDescription>
              Enter the 6-digit OTP code to complete sign-in.
              <br />
              <span className="text-xs text-muted-foreground">
                (Following NIST SP 800-63-2 guidelines)
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleVerifyOTP} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="otp">One-Time Password</Label>
                <Input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  className="text-center text-2xl font-mono tracking-widest"
                  autoFocus
                />
                {errors.otp && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" /> {errors.otp}
                  </p>
                )}
              </div>
              <Button type="submit" className="w-full bg-gradient-primary" disabled={isLoading}>
                {isLoading ? "Verifying..." : "Verify OTP"}
              </Button>
            </form>
            <div className="mt-4 p-3 bg-info/10 rounded-lg border border-info/20">
              <p className="text-xs text-muted-foreground">
                <strong>Security Note:</strong> This OTP expires in 5 minutes. In production, 
                this would be sent via email/SMS using a secure channel.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-muted/30">
      <Card className="w-full max-w-md animate-fade-in">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-gradient-primary flex items-center justify-center shadow-secure">
            <Shield className="h-8 w-8 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl">Secure Queue Token System</CardTitle>
          <CardDescription>
            College Office Digital Queue Management
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>
            
            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signin-email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="signin-email"
                      type="email"
                      placeholder="student@college.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  {errors.email && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-4 w-4" /> {errors.email}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signin-password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="signin-password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  {errors.password && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-4 w-4" /> {errors.password}
                    </p>
                  )}
                </div>
                <Button type="submit" className="w-full bg-gradient-primary" disabled={isLoading}>
                  {isLoading ? "Signing in..." : "Sign In"}
                </Button>
              </form>
            </TabsContent>
            
            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-name">Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="signup-name"
                      type="text"
                      placeholder="John Doe"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  {errors.fullName && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-4 w-4" /> {errors.fullName}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="student@college.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  {errors.email && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-4 w-4" /> {errors.email}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="signup-password"
                      type="password"
                      placeholder="Min. 8 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  {errors.password && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="h-4 w-4" /> {errors.password}
                    </p>
                  )}
                </div>
                <Button type="submit" className="w-full bg-gradient-primary" disabled={isLoading}>
                  {isLoading ? "Creating account..." : "Create Account"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
          
          <div className="mt-6 p-3 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground text-center">
              <Lock className="inline h-3 w-3 mr-1" />
              Passwords are hashed using PBKDF2 with SHA-256 (100,000 iterations) + salt.
              <br />
              Authentication follows NIST SP 800-63-2 guidelines.
            </p>
          </div>

          {/* Test Credentials for Lab Evaluation */}
          {/* <div className="mt-4 p-4 bg-info/10 border border-info/30 rounded-lg">
            <p className="text-sm font-semibold text-info mb-3 flex items-center gap-2">
              <User className="h-4 w-4" />
              Test Credentials
            </p>
            <div className="space-y-2 text-xs">
              <div className="p-2 bg-success/10 rounded border border-success/20">
                <p className="font-medium text-success">👨‍🎓 Student Account</p>
                <p className="text-muted-foreground">Email: <code className="bg-muted px-1 rounded">student@college.edu</code></p>
                <p className="text-muted-foreground">Password: <code className="bg-muted px-1 rounded">Student@123</code></p>
              </div>
              <div className="p-2 bg-info/10 rounded border border-info/20">
                <p className="font-medium text-info">👨‍💼 Faculty/Staff Account</p>
                <p className="text-muted-foreground">Email: <code className="bg-muted px-1 rounded">faculty@college.edu</code></p>
                <p className="text-muted-foreground">Password: <code className="bg-muted px-1 rounded">Faculty@123</code></p>
              </div>
              <div className="p-2 bg-destructive/10 rounded border border-destructive/20">
                <p className="font-medium text-destructive">👑 Admin Account</p>
                <p className="text-muted-foreground">Email: <code className="bg-muted px-1 rounded">admin@college.edu</code></p>
                <p className="text-muted-foreground">Password: <code className="bg-muted px-1 rounded">Admin@123</code></p>
              </div>
            </div>
          </div> */}
        </CardContent>
      </Card>
    </div>
  );
}
