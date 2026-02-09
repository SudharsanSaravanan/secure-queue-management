import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Activity, RefreshCw, User, FileText, Clock, Shield } from "lucide-react";

interface AuditEntry {
  id: string;
  action: string;
  actor_id: string;
  target_token_id: string | null;
  details: any;
  created_at: string;
}

const actionConfig: Record<string, { color: string; label: string }> = {
  VERIFY_TOKEN: { color: "bg-success text-success-foreground", label: "Verify" },
  CLOSE_TOKEN: { color: "bg-destructive text-destructive-foreground", label: "Close" },
  CREATE_TOKEN: { color: "bg-info text-info-foreground", label: "Create" },
};

export default function AuditLog() {
  const { user, role } = useAuth();
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    if (!user || role !== "admin") return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;
      setLogs(data || []);
    } catch (error: any) {
      console.error("Error fetching audit logs:", error);
      toast.error("Failed to load audit logs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [user, role]);

  if (role !== "admin") {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-muted-foreground">
            <Shield className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>Access Denied</p>
            <p className="text-sm">Only administrators can view audit logs.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Security Audit Log
          </CardTitle>
          <CardDescription>
            Track all token verification and closure activities
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={fetchLogs}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <RefreshCw className="h-5 w-5 animate-spin mr-2" />
            Loading audit logs...
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Activity className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No audit logs found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {logs.map((log) => {
              const config = actionConfig[log.action] || { 
                color: "bg-muted text-muted-foreground", 
                label: log.action 
              };
              
              return (
                <div
                  key={log.id}
                  className="p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <Badge className={config.color}>
                        {config.label}
                      </Badge>
                      <div className="space-y-1">
                        {log.details?.token_number && (
                          <div className="flex items-center gap-1 text-sm">
                            <FileText className="h-3 w-3 text-muted-foreground" />
                            <span className="font-mono">{log.details.token_number}</span>
                          </div>
                        )}
                        {log.details?.signature_valid !== undefined && (
                          <p className="text-xs text-muted-foreground">
                            Signature Valid: {log.details.signature_valid ? "✓ Yes" : "✗ No"}
                          </p>
                        )}
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <User className="h-3 w-3" />
                          <span>Actor: {log.actor_id?.substring(0, 8)}...</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {new Date(log.created_at).toLocaleString()}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
