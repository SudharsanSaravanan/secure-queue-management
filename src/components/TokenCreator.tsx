import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, Building, FileText, Shield, Key, Hash, RefreshCw } from "lucide-react";
import { 
  generateAESKey, 
  generateSigningKeyPair,
  encryptAES, 
  hashSHA256, 
  signData,
  exportKeyToJWK
} from "@/lib/crypto";
import TokenQRCode from "./TokenQRCode";

interface Office {
  id: string;
  name: string;
  code: string;
  description: string | null;
}

export default function TokenCreator() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [offices, setOffices] = useState<Office[]>([]);
  const [loadingOffices, setLoadingOffices] = useState(true);
  const [selectedOffice, setSelectedOffice] = useState<string>("");
  const [purpose, setPurpose] = useState("");
  const [createdToken, setCreatedToken] = useState<any>(null);
  const [cryptoDetails, setCryptoDetails] = useState<any>(null);

  useEffect(() => {
    fetchOffices();
  }, []);

  const fetchOffices = async () => {
    try {
      const { data, error } = await supabase
        .from("offices")
        .select("id, name, code, description")
        .eq("is_active", true)
        .order("name");

      if (error) throw error;
      setOffices(data || []);
      if (data && data.length > 0) {
        setSelectedOffice(data[0].code);
      }
    } catch (error) {
      console.error("Error fetching offices:", error);
      toast.error("Failed to load offices");
    } finally {
      setLoadingOffices(false);
    }
  };

  const generateTokenNumber = () => {
    const prefix = selectedOffice.substring(0, 3).toUpperCase();
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
  };

  const handleCreateToken = async () => {
    if (!purpose.trim()) {
      toast.error("Please enter a purpose for your visit");
      return;
    }

    if (!user) {
      toast.error("You must be logged in");
      return;
    }

    setIsLoading(true);

    try {
      const tokenNumber = generateTokenNumber();
      const timestamp = new Date().toISOString();
      const tokenData = `${tokenNumber}|${timestamp}|${user.id}`;

      // 1. Generate AES key for encryption
      const aesKey = await generateAESKey();
      const aesKeyJWK = await exportKeyToJWK(aesKey);

      // 2. Encrypt token data with AES
      const { encrypted, iv } = await encryptAES(tokenData, aesKey);

      // 3. Hash the token data using SHA-256
      const dataHash = await hashSHA256(tokenData);

      // 4. Generate signing key pair and create digital signature
      const signingKeyPair = await generateSigningKeyPair();
      const signature = await signData(dataHash, signingKeyPair.privateKey);
      
      // Export public key for verification during approval
      const publicKeyJWK = await exportKeyToJWK(signingKeyPair.publicKey);

      // 5. Create QR code data (encrypted + signature)
      const qrData = JSON.stringify({
        encrypted,
        iv,
        signature,
        hash: dataHash,
        tokenNumber,
        publicKey: publicKeyJWK,
      });

      // Store crypto details for display
      setCryptoDetails({
        aesKey: aesKeyJWK,
        encryptedData: encrypted.substring(0, 50) + "...",
        iv,
        hash: dataHash,
        signature: signature.substring(0, 50) + "...",
      });

      // Insert token into database
      const { data, error } = await supabase
        .from("queue_tokens")
        .insert({
          token_number: tokenNumber,
          user_id: user.id,
          office_code: selectedOffice,
          purpose: purpose.trim(),
          encrypted_data: encrypted,
          digital_signature: signature,
          signature_hash: dataHash,
          qr_data: qrData,
          public_key_jwk: publicKeyJWK as any,
          status: "pending",
        } as any)
        .select()
        .single();

      if (error) throw error;

      setCreatedToken(data);
      setPurpose("");
      toast.success("Token created successfully with encryption and digital signature!");

    } catch (error: any) {
      console.error("Error creating token:", error);
      toast.error(error.message || "Failed to create token");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Token Creation Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Create Queue Token
          </CardTitle>
          <CardDescription>
            Request a digital token with encryption and digital signature
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="office">Office</Label>
            {loadingOffices ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                <RefreshCw className="h-4 w-4 animate-spin" />
                Loading offices...
              </div>
            ) : offices.length === 0 ? (
              <p className="text-sm text-muted-foreground py-2">
                No offices available. Contact admin.
              </p>
            ) : (
              <Select value={selectedOffice} onValueChange={setSelectedOffice}>
                <SelectTrigger id="office">
                  <Building className="h-4 w-4 mr-2 text-muted-foreground" />
                  <SelectValue placeholder="Select office" />
                </SelectTrigger>
                <SelectContent>
                  {offices.map((office) => (
                    <SelectItem key={office.code} value={office.code}>
                      {office.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="purpose">Purpose of Visit</Label>
            <Textarea
              id="purpose"
              placeholder="Briefly describe your purpose..."
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              maxLength={500}
              rows={3}
            />
            <p className="text-xs text-muted-foreground text-right">
              {purpose.length}/500 characters
            </p>
          </div>

          <Button 
            onClick={handleCreateToken} 
            disabled={isLoading || !purpose.trim() || !selectedOffice}
            className="w-full bg-gradient-primary"
          >
            {isLoading ? "Creating..." : "Generate Secure Token"}
          </Button>

          {/* Security Features Info */}
          <div className="p-3 bg-muted/50 rounded-lg space-y-2">
            <p className="text-xs font-medium text-muted-foreground">Security Features Applied:</p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center gap-1">
                <Key className="h-3 w-3 text-info" />
                <span>AES-256 Encryption</span>
              </div>
              <div className="flex items-center gap-1">
                <Shield className="h-3 w-3 text-success" />
                <span>RSA-2048 Key Exchange</span>
              </div>
              <div className="flex items-center gap-1">
                <Hash className="h-3 w-3 text-warning" />
                <span>SHA-256 Hashing</span>
              </div>
              <div className="flex items-center gap-1">
                <FileText className="h-3 w-3 text-primary" />
                <span>Digital Signature</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Created Token Display */}
      {createdToken && (
        <Card className="animate-fade-in">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-success" />
              Token Created Successfully
            </CardTitle>
            <CardDescription>
              Token #{createdToken.token_number}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <TokenQRCode 
              tokenData={createdToken} 
              cryptoDetails={cryptoDetails}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
