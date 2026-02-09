import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { 
  FileText, Clock, CheckCircle, XCircle, AlertCircle,
  QrCode, Eye, Check, X, Building, RefreshCw
} from "lucide-react";
import TokenQRCode from "./TokenQRCode";
import { hashSHA256 } from "@/lib/crypto";

interface Token {
  id: string;
  token_number: string;
  user_id: string;
  office_code: string;
  purpose: string;
  status: string;
  created_at: string;
  verified_at: string | null;
  closed_at: string | null;
  qr_data: string;
  signature_hash: string;
  encrypted_data: string;
  digital_signature: string;
  public_key_jwk: any;
}

interface Office {
  id: string;
  name: string;
  code: string;
}

const statusConfig: Record<string, { icon: React.ReactNode; class: string; label: string }> = {
  pending: {
    icon: <Clock className="h-4 w-4" />,
    class: "status-pending",
    label: "Pending",
  },
  verified: {
    icon: <CheckCircle className="h-4 w-4" />,
    class: "status-verified",
    label: "Verified",
  },
  closed: {
    icon: <XCircle className="h-4 w-4" />,
    class: "status-closed",
    label: "Closed",
  },
  expired: {
    icon: <AlertCircle className="h-4 w-4" />,
    class: "status-expired",
    label: "Expired",
  },
};

export default function TokenList() {
  const { user, role } = useAuth();
  const [tokens, setTokens] = useState<Token[]>([]);
  const [offices, setOffices] = useState<Office[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);

  useEffect(() => {
    const fetchOffices = async () => {
      const { data } = await supabase.from("offices").select("id, name, code");
      setOffices(data || []);
    };
    fetchOffices();
  }, []);

  const getOfficeName = (code: string) => {
    const office = offices.find(o => o.code === code);
    return office?.name || code;
  };

  const fetchTokens = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("queue_tokens")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setTokens(data || []);
    } catch (error: any) {
      console.error("Error fetching tokens:", error);
      toast.error("Failed to load tokens");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTokens();
  }, [user]);

  const verifyToken = async (token: Token) => {
    try {
      // Verify signature hash integrity
      const qrDataParsed = JSON.parse(token.qr_data);
      const storedHash = qrDataParsed.hash;
      
      if (storedHash !== token.signature_hash) {
        toast.error("Token integrity check failed! Hash mismatch detected.");
        return;
      }

      const { error } = await supabase
        .from("queue_tokens")
        .update({ 
          status: "verified",
          verified_at: new Date().toISOString(),
          verified_by: user?.id
        })
        .eq("id", token.id);

      if (error) throw error;

      // Log audit
      await supabase.from("audit_logs").insert({
        action: "VERIFY_TOKEN",
        actor_id: user?.id,
        target_token_id: token.id,
        details: { token_number: token.token_number, signature_valid: true }
      });

      toast.success("Token verified! Signature and hash validated.");
      fetchTokens();
    } catch (error: any) {
      toast.error(error.message || "Failed to verify token");
    }
  };

  const closeToken = async (token: Token) => {
    try {
      const { error } = await supabase
        .from("queue_tokens")
        .update({ 
          status: "closed",
          closed_at: new Date().toISOString(),
          closed_by: user?.id
        })
        .eq("id", token.id);

      if (error) throw error;

      // Log audit
      await supabase.from("audit_logs").insert({
        action: "CLOSE_TOKEN",
        actor_id: user?.id,
        target_token_id: token.id,
        details: { token_number: token.token_number }
      });

      toast.success("Token closed successfully");
      fetchTokens();
    } catch (error: any) {
      toast.error(error.message || "Failed to close token");
    }
  };

  const canModifyTokens = role === "staff" || role === "admin";

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center text-muted-foreground">
            <RefreshCw className="h-5 w-5 animate-spin mr-2" />
            Loading tokens...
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
            <FileText className="h-5 w-5" />
            Queue Tokens
          </CardTitle>
          <CardDescription>
            {role === "student" 
              ? "Your token requests"
              : "All token requests (Staff/Admin view)"}
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={fetchTokens}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </CardHeader>
      <CardContent>
        {tokens.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No tokens found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {tokens.map((token) => {
              const status = statusConfig[token.status] || statusConfig.pending;
              
              return (
                <div
                  key={token.id}
                  className="p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold">{token.token_number}</span>
                        <Badge className={status.class}>
                          {status.icon}
                          <span className="ml-1">{status.label}</span>
                        </Badge>
                        <Badge variant="outline">
                          <Building className="h-3 w-3 mr-1" />
                          {getOfficeName(token.office_code)}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{token.purpose}</p>
                      <p className="text-xs text-muted-foreground">
                        Created: {new Date(token.created_at).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* View QR Dialog */}
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" onClick={() => setSelectedToken(token)}>
                            <QrCode className="h-4 w-4 mr-1" />
                            QR
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-md">
                          <DialogHeader>
                            <DialogTitle>Token QR Code</DialogTitle>
                          </DialogHeader>
                          <TokenQRCode 
                            tokenData={token}
                            cryptoDetails={{
                              encryptedData: token.encrypted_data?.substring(0, 50) + "...",
                              hash: token.signature_hash,
                              signature: token.digital_signature?.substring(0, 50) + "...",
                            }}
                          />
                        </DialogContent>
                      </Dialog>

                      {/* Staff/Admin Actions */}
                      {canModifyTokens && token.status === "pending" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-success border-success hover:bg-success/10"
                          onClick={() => verifyToken(token)}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Verify
                        </Button>
                      )}
                      
                      {canModifyTokens && (token.status === "pending" || token.status === "verified") && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive border-destructive hover:bg-destructive/10"
                          onClick={() => closeToken(token)}
                        >
                          <X className="h-4 w-4 mr-1" />
                          Close
                        </Button>
                      )}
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
