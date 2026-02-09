import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Shield, LogOut, Plus, FileText, Users, Activity,
  CheckCircle, Clock, XCircle, AlertTriangle, LayoutDashboard
} from "lucide-react";
import TokenCreator from "@/components/TokenCreator";
import TokenList from "@/components/TokenList";
import AuditLog from "@/components/AuditLog";
import SecurityInfo from "@/components/SecurityInfo";
import StaffDashboard from "@/components/StaffDashboard";
import AdminDashboard from "@/components/AdminDashboard";

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, role, loading, mfaVerified, signOut } = useAuth();
  
  // Set default tab based on role
  const getDefaultTab = () => {
    if (role === "staff" || role === "admin") return "dashboard";
    return "tokens";
  };
  
  const [activeTab, setActiveTab] = useState(getDefaultTab());

  useEffect(() => {
    if (!loading && (!user || !mfaVerified)) {
      navigate("/auth");
    }
  }, [user, loading, mfaVerified, navigate]);

  // Update active tab when role changes
  useEffect(() => {
    if (role === "staff" || role === "admin") {
      setActiveTab("dashboard");
    }
  }, [role]);

  if (loading || !user || !mfaVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const getRoleBadge = () => {
    const colors = {
      admin: "bg-destructive text-destructive-foreground",
      staff: "bg-info text-info-foreground",
      student: "bg-success text-success-foreground",
    };
    return (
      <Badge className={colors[role || "student"]}>
        {role?.toUpperCase() || "STUDENT"}
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/30">
      {/* Header */}
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-gradient-primary flex items-center justify-center shadow-secure">
              <Shield className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-semibold text-lg">Secure Queue Token System</h1>
              <p className="text-xs text-muted-foreground">College Office Management</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium">{user.email}</p>
              <div className="flex items-center gap-2 justify-end">
                {getRoleBadge()}
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <StatsCard
            title="Your Role"
            value={role?.toUpperCase() || "STUDENT"}
            icon={<Users className="h-5 w-5" />}
            description="Access Control Level"
          />
          <StatsCard
            title="Authentication"
            value="MFA Active"
            icon={<CheckCircle className="h-5 w-5 text-success" />}
            description="Two-Factor Enabled"
          />
          <StatsCard
            title="Encryption"
            value="AES-256"
            icon={<Shield className="h-5 w-5 text-info" />}
            description="RSA Key Exchange"
          />
          <StatsCard
            title="Integrity"
            value="SHA-256"
            icon={<Activity className="h-5 w-5 text-warning" />}
            description="Digital Signatures"
          />
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-flex">
            {/* Dashboard tab for staff and admin */}
            {(role === "staff" || role === "admin") && (
              <TabsTrigger value="dashboard" className="flex items-center gap-2">
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden sm:inline">Dashboard</span>
              </TabsTrigger>
            )}
            <TabsTrigger value="tokens" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Tokens</span>
            </TabsTrigger>
            {role === "student" && (
              <TabsTrigger value="create" className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Create Token</span>
              </TabsTrigger>
            )}
            {role === "admin" && (
              <TabsTrigger value="audit" className="flex items-center gap-2">
                <Activity className="h-4 w-4" />
                <span className="hidden sm:inline">Audit Log</span>
              </TabsTrigger>
            )}
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">Security Info</span>
            </TabsTrigger>
          </TabsList>

          {/* Staff Dashboard */}
          {role === "staff" && (
            <TabsContent value="dashboard" className="animate-fade-in">
              <StaffDashboard />
            </TabsContent>
          )}

          {/* Admin Dashboard */}
          {role === "admin" && (
            <TabsContent value="dashboard" className="animate-fade-in">
              <AdminDashboard />
            </TabsContent>
          )}

          <TabsContent value="tokens" className="animate-fade-in">
            <TokenList />
          </TabsContent>

          {role === "student" && (
            <TabsContent value="create" className="animate-fade-in">
              <TokenCreator />
            </TabsContent>
          )}

          {role === "admin" && (
            <TabsContent value="audit" className="animate-fade-in">
              <AuditLog />
            </TabsContent>
          )}

          <TabsContent value="security" className="animate-fade-in">
            <SecurityInfo />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function StatsCard({ 
  title, 
  value, 
  icon, 
  description 
}: { 
  title: string; 
  value: string; 
  icon: React.ReactNode; 
  description: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}
