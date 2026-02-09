import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  Users, FileText, CheckCircle, Clock, XCircle,
  RefreshCw, TrendingUp, AlertCircle, ScanLine, History
} from "lucide-react";
import QRScanner from "./faculty/QRScanner";

interface TokenStats {
  total: number;
  pending: number;
  verified: number;
  closed: number;
}

export default function StaffDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<TokenStats>({ total: 0, pending: 0, verified: 0, closed: 0 });
  const [recentCompleted, setRecentCompleted] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("scanner");

  const fetchStats = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data: tokens, error } = await supabase
        .from("queue_tokens")
        .select("status");

      if (error) throw error;

      const tokenStats = {
        total: tokens?.length || 0,
        pending: tokens?.filter(t => t.status === "pending").length || 0,
        verified: tokens?.filter(t => t.status === "verified").length || 0,
        closed: tokens?.filter(t => t.status === "closed").length || 0,
      };

      setStats(tokenStats);

      // Fetch recently completed tokens (by this faculty)
      const { data: completed, error: completedError } = await supabase
        .from("queue_tokens")
        .select("*")
        .eq("status", "closed")
        .eq("closed_by", user.id)
        .order("closed_at", { ascending: false })
        .limit(10);

      if (!completedError) {
        setRecentCompleted(completed || []);
      }
    } catch (error: any) {
      console.error("Error fetching stats:", error);
      toast.error("Failed to load dashboard stats");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [user]);

  const officeLabels: Record<string, string> = {
    hod_room: "HOD Room",
    admin_office: "Admin Office",
    lab_incharge: "Lab In-Charge",
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center text-muted-foreground">
            <RefreshCw className="h-5 w-5 animate-spin mr-2" />
            Loading dashboard...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Faculty Welcome */}
      <Card className="bg-gradient-to-r from-info/10 to-info/5 border-info/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-info" />
            Faculty Dashboard
          </CardTitle>
          <CardDescription>
            Scan approved QR codes when students arrive to mark their tokens as "Done". 
            Only tokens approved by admin will appear here.
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatsCard
          title="Waiting (Approved)"
          value={stats.verified}
          icon={<Clock className="h-5 w-5 text-warning" />}
          description="Ready for service"
          highlight={stats.verified > 0}
        />
        <StatsCard
          title="Pending Approval"
          value={stats.pending}
          icon={<AlertCircle className="h-5 w-5 text-muted-foreground" />}
          description="With admin"
        />
        <StatsCard
          title="Completed Today"
          value={recentCompleted.filter(t => 
            new Date(t.closed_at).toDateString() === new Date().toDateString()
          ).length}
          icon={<CheckCircle className="h-5 w-5 text-success" />}
          description="Marked as done"
        />
        <StatsCard
          title="Total Completed"
          value={recentCompleted.length}
          icon={<TrendingUp className="h-5 w-5 text-info" />}
          description="By you"
        />
      </div>

      {/* Faculty Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="scanner" className="flex items-center gap-2">
            <ScanLine className="h-4 w-4" />
            QR Scanner
            {stats.verified > 0 && (
              <Badge variant="default" className="ml-1 px-1.5 py-0 text-xs bg-success">
                {stats.verified}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <History className="h-4 w-4" />
            My Completed
          </TabsTrigger>
        </TabsList>

        <TabsContent value="scanner" className="mt-6">
          <QRScanner />
        </TabsContent>

        <TabsContent value="history" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-5 w-5" />
                  Recently Completed by You
                </CardTitle>
                <CardDescription>Tokens you have marked as done</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={fetchStats}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              {recentCompleted.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No completed tokens yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentCompleted.map((token) => (
                    <div
                      key={token.id}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-success/20 flex items-center justify-center">
                          <CheckCircle className="h-5 w-5 text-success" />
                        </div>
                        <div>
                          <p className="font-mono font-semibold">{token.token_number}</p>
                          <p className="text-sm text-muted-foreground">
                            {officeLabels[token.office_type]} • {token.purpose?.substring(0, 30)}...
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge className="bg-muted text-muted-foreground">Done</Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(token.closed_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Staff Permissions Info */}
      <Card className="bg-muted/30">
        <CardHeader>
          <CardTitle className="text-sm">Your Permissions (Faculty Role)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-success" />
              <span>View approved tokens</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-success" />
              <span>Scan QR codes</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-success" />
              <span>Mark tokens as done</span>
            </div>
            <div className="flex items-center gap-2">
              <XCircle className="h-4 w-4 text-destructive" />
              <span className="text-muted-foreground">Cannot approve/reject tokens</span>
            </div>
            <div className="flex items-center gap-2">
              <XCircle className="h-4 w-4 text-destructive" />
              <span className="text-muted-foreground">Cannot view audit logs</span>
            </div>
            <div className="flex items-center gap-2">
              <XCircle className="h-4 w-4 text-destructive" />
              <span className="text-muted-foreground">Cannot manage users</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatsCard({
  title,
  value,
  icon,
  description,
  highlight = false,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  description: string;
  highlight?: boolean;
}) {
  return (
    <Card className={highlight ? "border-success/50 bg-success/5" : ""}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className={`text-3xl font-bold ${highlight ? "text-success" : ""}`}>
          {value}
        </div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}
