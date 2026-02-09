import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Crown, FileText, CheckCircle, Clock, XCircle,
  RefreshCw, Users, Shield, Activity, AlertTriangle,
  Database, Key, Lock, ClipboardList, UserPlus, Building
} from "lucide-react";
import TokenManagement from "./admin/TokenManagement";
import UserManagement from "./admin/UserManagement";
import OfficeManagement from "./admin/OfficeManagement";

interface DashboardStats {
  totalTokens: number;
  pendingTokens: number;
  verifiedTokens: number;
  closedTokens: number;
  totalUsers: number;
  auditLogs: number;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalTokens: 0,
    pendingTokens: 0,
    verifiedTokens: 0,
    closedTokens: 0,
    totalUsers: 0,
    auditLogs: 0,
  });
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  const fetchStats = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Fetch token stats
      const { data: tokens, error: tokensError } = await supabase
        .from("queue_tokens")
        .select("status");

      if (tokensError) throw tokensError;

      // Fetch user count
      const { data: users, error: usersError } = await supabase
        .from("profiles")
        .select("id");

      // Fetch audit log count
      const { data: audits, error: auditsError } = await supabase
        .from("audit_logs")
        .select("id");

      // Fetch recent audit logs
      const { data: logs, error: logsError } = await supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5);

      setStats({
        totalTokens: tokens?.length || 0,
        pendingTokens: tokens?.filter(t => t.status === "pending").length || 0,
        verifiedTokens: tokens?.filter(t => t.status === "verified").length || 0,
        closedTokens: tokens?.filter(t => t.status === "closed").length || 0,
        totalUsers: users?.length || 0,
        auditLogs: audits?.length || 0,
      });

      if (!logsError) {
        setRecentLogs(logs || []);
      }
    } catch (error: any) {
      console.error("Error fetching admin stats:", error);
      toast.error("Failed to load admin dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [user]);

  const actionConfig: Record<string, { color: string; icon: React.ReactNode }> = {
    VERIFY_TOKEN: { color: "bg-success/20 text-success", icon: <CheckCircle className="h-3 w-3" /> },
    APPROVE_TOKEN: { color: "bg-success/20 text-success", icon: <CheckCircle className="h-3 w-3" /> },
    CLOSE_TOKEN: { color: "bg-destructive/20 text-destructive", icon: <XCircle className="h-3 w-3" /> },
    REJECT_TOKEN: { color: "bg-destructive/20 text-destructive", icon: <XCircle className="h-3 w-3" /> },
    CREATE_TOKEN: { color: "bg-info/20 text-info", icon: <FileText className="h-3 w-3" /> },
    CREATE_USER: { color: "bg-primary/20 text-primary", icon: <UserPlus className="h-3 w-3" /> },
    COMPLETE_TOKEN: { color: "bg-success/20 text-success", icon: <CheckCircle className="h-3 w-3" /> },
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center text-muted-foreground">
            <RefreshCw className="h-5 w-5 animate-spin mr-2" />
            Loading admin dashboard...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Admin Welcome */}
      <Card className="bg-gradient-to-r from-destructive/10 to-destructive/5 border-destructive/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-destructive" />
            Administrator Dashboard
          </CardTitle>
          <CardDescription>
            Full system access. Approve/reject token requests, manage users, and monitor all activities.
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatsCard
          title="Total Tokens"
          value={stats.totalTokens}
          icon={<FileText className="h-5 w-5 text-primary" />}
        />
        <StatsCard
          title="Pending"
          value={stats.pendingTokens}
          icon={<Clock className="h-5 w-5 text-warning" />}
          highlight={stats.pendingTokens > 0}
        />
        <StatsCard
          title="Approved"
          value={stats.verifiedTokens}
          icon={<CheckCircle className="h-5 w-5 text-success" />}
        />
        <StatsCard
          title="Closed"
          value={stats.closedTokens}
          icon={<XCircle className="h-5 w-5 text-muted-foreground" />}
        />
        <StatsCard
          title="Users"
          value={stats.totalUsers}
          icon={<Users className="h-5 w-5 text-info" />}
        />
        <StatsCard
          title="Audit Logs"
          value={stats.auditLogs}
          icon={<Activity className="h-5 w-5 text-destructive" />}
        />
      </div>

      {/* Admin Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="tokens" className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4" />
            Token Requests
            {stats.pendingTokens > 0 && (
              <Badge variant="destructive" className="ml-1 px-1.5 py-0 text-xs">
                {stats.pendingTokens}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="offices" className="flex items-center gap-2">
            <Building className="h-4 w-4" />
            Offices
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Users
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Security
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6 mt-6">
          {/* Recent Audit Activity */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Recent Audit Activity
                </CardTitle>
                <CardDescription>Latest security events</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={fetchStats}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              {recentLogs.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">
                  <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No audit logs yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentLogs.map((log) => {
                    const config = actionConfig[log.action] || { 
                      color: "bg-muted", 
                      icon: <AlertTriangle className="h-3 w-3" /> 
                    };
                    return (
                      <div
                        key={log.id}
                        className="flex items-center justify-between p-2 border rounded hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <Badge className={config.color}>
                            {config.icon}
                            <span className="ml-1">{log.action}</span>
                          </Badge>
                          {log.details?.token_number && (
                            <span className="font-mono text-xs">
                              {log.details.token_number}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {new Date(log.created_at).toLocaleTimeString()}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tokens" className="mt-6">
          <TokenManagement />
        </TabsContent>

        <TabsContent value="offices" className="mt-6">
          <OfficeManagement />
        </TabsContent>

        <TabsContent value="users" className="mt-6">
          <UserManagement />
        </TabsContent>

        <TabsContent value="security" className="mt-6">
          {/* Security Compliance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Security Compliance Status
              </CardTitle>
              <CardDescription>System security implementation checklist</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <ComplianceItem
                  icon={<Lock className="h-4 w-4" />}
                  title="Password Hashing"
                  description="PBKDF2 + SHA-256 (100k iterations)"
                  status="active"
                />
                <ComplianceItem
                  icon={<Key className="h-4 w-4" />}
                  title="Encryption"
                  description="AES-256-GCM with RSA-2048 key exchange"
                  status="active"
                />
                <ComplianceItem
                  icon={<Shield className="h-4 w-4" />}
                  title="Digital Signatures"
                  description="RSA-2048 PKCS#1 v1.5"
                  status="active"
                />
                <ComplianceItem
                  icon={<Database className="h-4 w-4" />}
                  title="Row-Level Security"
                  description="Supabase RLS policies enabled"
                  status="active"
                />
                <ComplianceItem
                  icon={<Activity className="h-4 w-4" />}
                  title="Audit Logging"
                  description="All token actions logged"
                  status="active"
                />
                <ComplianceItem
                  icon={<Users className="h-4 w-4" />}
                  title="MFA Authentication"
                  description="Email OTP (simulated)"
                  status="active"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StatsCard({
  title,
  value,
  icon,
  highlight = false,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <Card className={highlight ? "border-warning/50 bg-warning/5" : ""}>
      <CardContent className="pt-4">
        <div className="flex items-center justify-between mb-2">
          {icon}
        </div>
        <div className={`text-2xl font-bold ${highlight ? "text-warning" : ""}`}>
          {value}
        </div>
        <p className="text-xs text-muted-foreground">{title}</p>
      </CardContent>
    </Card>
  );
}

function ComplianceItem({
  icon,
  title,
  description,
  status,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  status: "active" | "warning" | "error";
}) {
  const statusColors = {
    active: "text-success",
    warning: "text-warning",
    error: "text-destructive",
  };

  return (
    <div className="flex items-center justify-between p-2 border rounded">
      <div className="flex items-center gap-3">
        <div className="text-muted-foreground">{icon}</div>
        <div>
          <p className="font-medium text-sm">{title}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <CheckCircle className={`h-5 w-5 ${statusColors[status]}`} />
    </div>
  );
}
