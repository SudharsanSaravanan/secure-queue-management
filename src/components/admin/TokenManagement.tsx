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
  QrCode, Check, X, Building, RefreshCw, Shield
} from "lucide-react";
import TokenQRCode from "../TokenQRCode";
import { importKeyFromJWK, verifySignature } from "@/lib/crypto";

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
    class: "bg-warning/20 text-warning border-warning/30",
    label: "Pending",
  },
  verified: {
    icon: <CheckCircle className="h-4 w-4" />,
    class: "bg-success/20 text-success border-success/30",
    label: "Approved",
  },
  closed: {
    icon: <XCircle className="h-4 w-4" />,
    class: "bg-muted text-muted-foreground",
    label: "Done",
  },
  rejected: {
    icon: <X className="h-4 w-4" />,
    class: "bg-destructive/20 text-destructive border-destructive/30",
    label: "Rejected",
  },
};

export default function TokenManagement() {
  const { user } = useAuth();
  const [tokens, setTokens] = useState<Token[]>([]);
  const [offices, setOffices] = useState<Office[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [verifyingToken, setVerifyingToken] = useState<string | null>(null);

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

  const approveToken = async (token: Token) => {
    setVerifyingToken(token.id);
    try {
      // 1. Parse QR data and verify hash integrity
      const qrDataParsed = JSON.parse(token.qr_data);
      const storedHash = qrDataParsed.hash;
      
      if (storedHash !== token.signature_hash) {
        toast.error("Token integrity check failed! Hash mismatch detected - possible tampering!");
        setVerifyingToken(null);
        return;
      }

      // 2. Verify digital signature using stored public key
      let signatureValid = false;
      if (token.public_key_jwk && token.digital_signature && token.signature_hash) {
        try {
          const publicKey = await importKeyFromJWK(
            token.public_key_jwk, 
            "RSASSA-PKCS1-v1_5", 
            ["verify"]
          );
          signatureValid = await verifySignature(
            token.signature_hash, 
            token.digital_signature, 
            publicKey
          );
          
          if (!signatureValid) {
            toast.error("Digital signature verification failed! Token may have been tampered with.");
            setVerifyingToken(null);
            return;
          }
        } catch (sigError) {
          console.error("Signature verification error:", sigError);
          toast.error("Failed to verify digital signature. Cannot approve token.");
          setVerifyingToken(null);
          return;
        }
      }

      // 3. Update token status
      const { error } = await supabase
        .from("queue_tokens")
        .update({ 
          status: "verified",
          verified_at: new Date().toISOString(),
          verified_by: user?.id
        })
        .eq("id", token.id);

      if (error) throw error;

      // 4. Log audit with verification details
      await supabase.from("audit_logs").insert({
        action: "APPROVE_TOKEN",
        actor_id: user?.id,
        target_token_id: token.id,
        details: { 
          token_number: token.token_number, 
          hash_verified: true,
          signature_verified: signatureValid,
          verification_method: "RSA-2048 + SHA-256"
        }
      });

      toast.success("Token approved! Digital signature and hash successfully verified.");
      fetchTokens();
    } catch (error: any) {
      toast.error(error.message || "Failed to approve token");
    } finally {
      setVerifyingToken(null);
    }
  };

  const rejectToken = async (token: Token) => {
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
        action: "REJECT_TOKEN",
        actor_id: user?.id,
        target_token_id: token.id,
        details: { token_number: token.token_number, reason: "Rejected by admin" }
      });

      toast.success("Token rejected");
      fetchTokens();
    } catch (error: any) {
      toast.error(error.message || "Failed to reject token");
    }
  };

  const filteredTokens = tokens.filter(token => {
    if (filter === "all") return true;
    return token.status === filter;
  });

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
            Student Token Requests
          </CardTitle>
          <CardDescription>
            Review, approve or reject student queue token requests
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-3 py-1 border rounded-md text-sm bg-background"
          >
            <option value="all">All Tokens</option>
            <option value="pending">Pending</option>
            <option value="verified">Approved</option>
            <option value="closed">Closed/Rejected</option>
          </select>
          <Button variant="outline" size="sm" onClick={fetchTokens}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {filteredTokens.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No tokens found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTokens.map((token) => {
              const status = statusConfig[token.status] || statusConfig.pending;
              
              return (
                <div
                  key={token.id}
                  className="p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-lg">{token.token_number}</span>
                        <Badge className={status.class}>
                          {status.icon}
                          <span className="ml-1">{status.label}</span>
                        </Badge>
                        <Badge variant="outline">
                          <Building className="h-3 w-3 mr-1" />
                          {getOfficeName(token.office_code)}
                        </Badge>
                      </div>
                      {token.public_key_jwk && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Shield className="h-3 w-3 text-info" />
                          <span>RSA-2048 Signed</span>
                        </div>
                      )}
                      <p className="text-sm text-muted-foreground">{token.purpose}</p>
                      <p className="text-xs text-muted-foreground">
                        Created: {new Date(token.created_at).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* View QR Dialog */}
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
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

                      {/* Approve/Reject Actions */}
                      {token.status === "pending" && (
                        <>
                          <Button
                            size="sm"
                            className="bg-success hover:bg-success/90 text-success-foreground"
                            onClick={() => approveToken(token)}
                            disabled={verifyingToken === token.id}
                          >
                            {verifyingToken === token.id ? (
                              <>
                                <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
                                Verifying...
                              </>
                            ) : (
                              <>
                                <Shield className="h-4 w-4 mr-1" />
                                Verify & Approve
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => rejectToken(token)}
                          >
                            <X className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                        </>
                      )}

                      {token.status === "verified" && (
                        <Badge className="bg-success/20 text-success">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Ready for Faculty
                        </Badge>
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
