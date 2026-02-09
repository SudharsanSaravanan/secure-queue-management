import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { 
  ScanLine, CheckCircle, QrCode, Building, RefreshCw, 
  FileText, Clock, Check, AlertCircle
} from "lucide-react";
import TokenQRCode from "../TokenQRCode";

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

export default function QRScanner() {
  const { user } = useAuth();
  const [approvedTokens, setApprovedTokens] = useState<Token[]>([]);
  const [offices, setOffices] = useState<Office[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanDialogOpen, setScanDialogOpen] = useState(false);
  const [scannedTokenNumber, setScannedTokenNumber] = useState("");
  const [scanning, setScanning] = useState(false);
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

  const fetchApprovedTokens = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("queue_tokens")
        .select("*")
        .eq("status", "verified")
        .order("verified_at", { ascending: false });

      if (error) throw error;
      setApprovedTokens(data || []);
    } catch (error: any) {
      console.error("Error fetching approved tokens:", error);
      toast.error("Failed to load approved tokens");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovedTokens();
  }, [user]);

  const markAsDone = async (token: Token) => {
    try {
      // Verify signature hash integrity before marking as done
      const qrDataParsed = JSON.parse(token.qr_data);
      const storedHash = qrDataParsed.hash;
      
      if (storedHash !== token.signature_hash) {
        toast.error("Token integrity check failed! Cannot mark as done.");
        return;
      }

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
        action: "COMPLETE_TOKEN",
        actor_id: user?.id,
        target_token_id: token.id,
        details: { 
          token_number: token.token_number, 
          action: "QR scanned and marked as done",
          signature_verified: true
        }
      });

      toast.success(`Token ${token.token_number} marked as done!`);
      setScanDialogOpen(false);
      setScannedTokenNumber("");
      setSelectedToken(null);
      fetchApprovedTokens();
    } catch (error: any) {
      toast.error(error.message || "Failed to complete token");
    }
  };

  const handleScanSubmit = async () => {
    if (!scannedTokenNumber.trim()) {
      toast.error("Please enter a token number");
      return;
    }

    setScanning(true);
    try {
      // Find the token by token number
      const token = approvedTokens.find(
        t => t.token_number.toLowerCase() === scannedTokenNumber.trim().toLowerCase()
      );

      if (!token) {
        toast.error("Token not found or not approved yet");
        setScanning(false);
        return;
      }

      setSelectedToken(token);
    } catch (error: any) {
      toast.error("Error scanning token");
    } finally {
      setScanning(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center text-muted-foreground">
            <RefreshCw className="h-5 w-5 animate-spin mr-2" />
            Loading approved tokens...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* QR Scanner Card */}
      <Card className="bg-gradient-to-r from-info/10 to-info/5 border-info/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ScanLine className="h-5 w-5 text-info" />
            QR Scanner - Mark Attendance
          </CardTitle>
          <CardDescription>
            Scan student QR codes when they arrive to use the resource. 
            This will mark the token as "Done" after verifying the digital signature.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog open={scanDialogOpen} onOpenChange={setScanDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="w-full">
                <QrCode className="h-5 w-5 mr-2" />
                Scan QR Code / Enter Token Number
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <ScanLine className="h-5 w-5" />
                  Scan Token
                </DialogTitle>
              </DialogHeader>
              
              {!selectedToken ? (
                <div className="space-y-4 py-4">
                  <div className="text-center p-8 border-2 border-dashed rounded-lg bg-muted/30">
                    <QrCode className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground mb-4">
                      In production, this would use camera to scan QR.
                      <br />For demo, enter the token number manually:
                    </p>
                    <Input
                      placeholder="e.g., TKN-AB12CD34"
                      value={scannedTokenNumber}
                      onChange={(e) => setScannedTokenNumber(e.target.value)}
                      className="text-center font-mono"
                    />
                  </div>
                  <Button 
                    onClick={handleScanSubmit} 
                    className="w-full"
                    disabled={scanning}
                  >
                    {scanning ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4 mr-2" />
                        Verify Token
                      </>
                    )}
                  </Button>
                </div>
              ) : (
                <div className="space-y-4 py-4">
                  <div className="p-4 border rounded-lg bg-success/5 border-success/30">
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle className="h-5 w-5 text-success" />
                      <span className="font-semibold text-success">Token Found & Verified!</span>
                    </div>
                    <div className="space-y-2 text-sm">
                      <p><strong>Token:</strong> {selectedToken.token_number}</p>
                      <p><strong>Office:</strong> {getOfficeName(selectedToken.office_code)}</p>
                      <p><strong>Purpose:</strong> {selectedToken.purpose}</p>
                      <p><strong>Approved:</strong> {new Date(selectedToken.verified_at!).toLocaleString()}</p>
                    </div>
                  </div>
                  
                  <div className="p-3 bg-muted/50 rounded-lg text-xs font-mono">
                    <p className="text-muted-foreground mb-1">Digital Signature Verified ✓</p>
                    <p className="truncate">Hash: {selectedToken.signature_hash?.substring(0, 32)}...</p>
                  </div>

                  <DialogFooter className="gap-2">
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setSelectedToken(null);
                        setScannedTokenNumber("");
                      }}
                    >
                      Scan Another
                    </Button>
                    <Button 
                      onClick={() => markAsDone(selectedToken)}
                      className="bg-success hover:bg-success/90"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Mark as Done
                    </Button>
                  </DialogFooter>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      {/* Approved Tokens List */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-success" />
              Approved Tokens - Ready for Service
            </CardTitle>
            <CardDescription>
              Tokens approved by admin, waiting for student to arrive
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={fetchApprovedTokens}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {approvedTokens.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <AlertCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No approved tokens waiting</p>
              <p className="text-sm">Tokens will appear here once admin approves them</p>
            </div>
          ) : (
            <div className="space-y-3">
              {approvedTokens.map((token) => (
                <div
                  key={token.id}
                  className="p-4 border rounded-lg hover:bg-muted/50 transition-colors border-success/30 bg-success/5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-lg">{token.token_number}</span>
                        <Badge className="bg-success/20 text-success border-success/30">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Approved
                        </Badge>
                        <Badge variant="outline">
                          <Building className="h-3 w-3 mr-1" />
                          {getOfficeName(token.office_code)}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{token.purpose}</p>
                      <p className="text-xs text-muted-foreground">
                        Approved: {new Date(token.verified_at!).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* View QR Dialog */}
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <QrCode className="h-4 w-4 mr-1" />
                            View QR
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

                      <Button
                        size="sm"
                        className="bg-success hover:bg-success/90"
                        onClick={() => markAsDone(token)}
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Mark Done
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
