import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Shield, Key, Lock, Hash, FileText, Users, 
  AlertTriangle, CheckCircle, XCircle, RefreshCw,
  QrCode, Fingerprint
} from "lucide-react";

export default function SecurityInfo() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Security Documentation
        </CardTitle>
        <CardDescription>
          Comprehensive overview of security features implemented in this system
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="auth" className="w-full">
          <TabsList className="grid w-full grid-cols-3 lg:grid-cols-6">
            <TabsTrigger value="auth">Auth</TabsTrigger>
            <TabsTrigger value="acl">ACL</TabsTrigger>
            <TabsTrigger value="crypto">Encryption</TabsTrigger>
            <TabsTrigger value="hash">Hashing</TabsTrigger>
            <TabsTrigger value="encoding">Encoding</TabsTrigger>
            <TabsTrigger value="threats">Threats</TabsTrigger>
          </TabsList>

          {/* Authentication */}
          <TabsContent value="auth" className="space-y-4 animate-fade-in">
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary" />
                Authentication (NIST SP 800-63-2)
              </h3>
              
              <div className="grid gap-3 md:grid-cols-2">
                <InfoCard
                  title="Single-Factor Authentication"
                  icon={<Key className="h-4 w-4" />}
                  items={[
                    "Username (email) + Password",
                    "Password hashed with PBKDF2-SHA256",
                    "100,000 iterations for key derivation",
                    "16-byte random salt per password"
                  ]}
                />
                <InfoCard
                  title="Multi-Factor Authentication (MFA)"
                  icon={<Fingerprint className="h-4 w-4" />}
                  items={[
                    "Password + Email OTP (simulated)",
                    "6-digit time-limited OTP codes",
                    "5-minute OTP expiration",
                    "Single-use OTP tokens"
                  ]}
                />
              </div>

              <div className="p-3 bg-info/10 rounded-lg border border-info/20">
                <p className="text-sm">
                  <strong>NIST Compliance:</strong> This implementation follows NIST SP 800-63-2 
                  authentication guidelines with memorized secret (password) as the primary 
                  authenticator and OTP as the secondary factor.
                </p>
              </div>
            </div>
          </TabsContent>

          {/* Access Control */}
          <TabsContent value="acl" className="space-y-4 animate-fade-in">
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                Access Control List (ACL)
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-3">Subject (Role)</th>
                      <th className="text-left py-2 px-3">Queue Tokens</th>
                      <th className="text-left py-2 px-3">Token Status</th>
                      <th className="text-left py-2 px-3">Audit Logs</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b">
                      <td className="py-2 px-3">
                        <Badge className="bg-success text-success-foreground">Student</Badge>
                      </td>
                      <td className="py-2 px-3">Create, View Own</td>
                      <td className="py-2 px-3">View Own</td>
                      <td className="py-2 px-3 text-destructive">No Access</td>
                    </tr>
                    <tr className="border-b">
                      <td className="py-2 px-3">
                        <Badge className="bg-info text-info-foreground">Staff</Badge>
                      </td>
                      <td className="py-2 px-3">View All</td>
                      <td className="py-2 px-3">Verify, Close</td>
                      <td className="py-2 px-3 text-destructive">No Access</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3">
                        <Badge className="bg-destructive text-destructive-foreground">Admin</Badge>
                      </td>
                      <td className="py-2 px-3">View All</td>
                      <td className="py-2 px-3">Verify, Close</td>
                      <td className="py-2 px-3 text-success">Full Access</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="p-3 bg-warning/10 rounded-lg border border-warning/20">
                <p className="text-sm">
                  <strong>Implementation:</strong> ACL is enforced using Row-Level Security (RLS) 
                  policies with security definer functions to prevent recursive policy evaluation.
                </p>
              </div>
            </div>
          </TabsContent>

          {/* Encryption */}
          <TabsContent value="crypto" className="space-y-4 animate-fade-in">
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <Key className="h-4 w-4 text-primary" />
                Encryption & Key Exchange
              </h3>

              <div className="grid gap-3 md:grid-cols-2">
                <InfoCard
                  title="AES-256-GCM Encryption"
                  icon={<Lock className="h-4 w-4" />}
                  items={[
                    "256-bit key length",
                    "Galois/Counter Mode (GCM)",
                    "96-bit random IV per encryption",
                    "Authenticated encryption (AEAD)"
                  ]}
                />
                <InfoCard
                  title="RSA-2048 Key Exchange"
                  icon={<Key className="h-4 w-4" />}
                  items={[
                    "2048-bit modulus length",
                    "OAEP padding with SHA-256",
                    "Public key encrypts AES key",
                    "Private key for decryption"
                  ]}
                />
              </div>

              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs font-mono">
                  Flow: TokenData → AES-256-GCM(data, AES_key) → RSA-OAEP(AES_key, pub_key)
                </p>
              </div>
            </div>
          </TabsContent>

          {/* Hashing & Signatures */}
          <TabsContent value="hash" className="space-y-4 animate-fade-in">
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <Hash className="h-4 w-4 text-primary" />
                Hashing & Digital Signatures
              </h3>

              <div className="grid gap-3 md:grid-cols-2">
                <InfoCard
                  title="SHA-256 Hashing"
                  icon={<Hash className="h-4 w-4" />}
                  items={[
                    "256-bit hash output",
                    "Collision-resistant",
                    "Used for data integrity",
                    "Token fingerprinting"
                  ]}
                />
                <InfoCard
                  title="Digital Signature (RSASSA-PKCS1-v1_5)"
                  icon={<FileText className="h-4 w-4" />}
                  items={[
                    "Sign: Hash → Private Key",
                    "Verify: Signature + Public Key",
                    "Non-repudiation guarantee",
                    "Integrity verification"
                  ]}
                />
              </div>

              <div className="p-3 bg-success/10 rounded-lg border border-success/20">
                <p className="text-sm">
                  <strong>Verification Process:</strong> Staff verify tokens by checking that 
                  the stored hash matches the QR code hash, confirming token authenticity and 
                  that no tampering occurred.
                </p>
              </div>
            </div>
          </TabsContent>

          {/* Encoding */}
          <TabsContent value="encoding" className="space-y-4 animate-fade-in">
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <QrCode className="h-4 w-4 text-primary" />
                Encoding Techniques
              </h3>

              <InfoCard
                title="QR Code Generation"
                icon={<QrCode className="h-4 w-4" />}
                items={[
                  "Contains: Encrypted token data + Digital signature",
                  "Error correction level: H (30% recovery)",
                  "Base64 encoding for binary data",
                  "JSON structure for multiple fields"
                ]}
              />

              <div className="p-3 bg-muted rounded-lg space-y-2">
                <p className="text-sm font-medium">QR Code Contents:</p>
                <pre className="text-xs bg-background p-2 rounded overflow-x-auto">
{`{
  "encrypted": "base64_encrypted_data",
  "iv": "base64_initialization_vector",
  "signature": "base64_digital_signature",
  "hash": "sha256_hex_hash",
  "tokenNumber": "XXX-XXXXX-XXXX"
}`}
                </pre>
              </div>
            </div>
          </TabsContent>

          {/* Threats */}
          <TabsContent value="threats" className="space-y-4 animate-fade-in">
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-warning" />
                Security Threats & Countermeasures
              </h3>

              <div className="space-y-3">
                <ThreatCard
                  threat="Fake Token Generation"
                  risk="High"
                  countermeasures={[
                    "Digital signatures verify authenticity",
                    "Hash integrity checks",
                    "Server-side validation required"
                  ]}
                />
                <ThreatCard
                  threat="Token Reuse Attack"
                  risk="Medium"
                  countermeasures={[
                    "Unique token numbers",
                    "Status tracking (pending/verified/closed)",
                    "Timestamp validation"
                  ]}
                />
                <ThreatCard
                  threat="Replay Attack"
                  risk="Medium"
                  countermeasures={[
                    "Timestamp included in encrypted data",
                    "OTP single-use enforcement",
                    "Token expiration mechanism"
                  ]}
                />
                <ThreatCard
                  threat="Brute-Force Login"
                  risk="High"
                  countermeasures={[
                    "PBKDF2 with 100k iterations",
                    "MFA requirement",
                    "Rate limiting (server-side)"
                  ]}
                />
                <ThreatCard
                  threat="Unauthorized Access"
                  risk="High"
                  countermeasures={[
                    "Role-based access control (RBAC)",
                    "Row-Level Security (RLS)",
                    "JWT validation on all requests"
                  ]}
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function InfoCard({ 
  title, 
  icon, 
  items 
}: { 
  title: string; 
  icon: React.ReactNode; 
  items: string[];
}) {
  return (
    <div className="p-4 border rounded-lg bg-card">
      <h4 className="font-medium flex items-center gap-2 mb-3">
        {icon}
        {title}
      </h4>
      <ul className="space-y-1 text-sm text-muted-foreground">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2">
            <CheckCircle className="h-3 w-3 mt-1 text-success flex-shrink-0" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ThreatCard({ 
  threat, 
  risk, 
  countermeasures 
}: { 
  threat: string; 
  risk: string; 
  countermeasures: string[];
}) {
  const riskColors: Record<string, string> = {
    High: "bg-destructive text-destructive-foreground",
    Medium: "bg-warning text-warning-foreground",
    Low: "bg-success text-success-foreground",
  };

  return (
    <div className="p-4 border rounded-lg bg-card">
      <div className="flex items-center justify-between mb-2">
        <h4 className="font-medium flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-warning" />
          {threat}
        </h4>
        <Badge className={riskColors[risk]}>{risk} Risk</Badge>
      </div>
      <ul className="space-y-1 text-sm text-muted-foreground">
        {countermeasures.map((item, i) => (
          <li key={i} className="flex items-start gap-2">
            <Shield className="h-3 w-3 mt-1 text-primary flex-shrink-0" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
