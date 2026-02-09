import { QRCodeSVG } from "qrcode.react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  QrCode, Key, Hash, FileText, Clock, Building,
  CheckCircle, AlertCircle, XCircle
} from "lucide-react";

interface TokenQRCodeProps {
  tokenData: {
    id: string;
    token_number: string;
    office_code?: string;
    office_type?: string;
    purpose: string;
    status: string;
    created_at: string;
    qr_data: string;
    signature_hash: string;
  };
  cryptoDetails?: {
    aesKey?: any;
    encryptedData?: string;
    iv?: string;
    hash?: string;
    signature?: string;
  };
  showDetails?: boolean;
}

const officeLabels: Record<string, string> = {
  hod_room: "HOD Room",
  admin_office: "Admin Office",
  lab_incharge: "Lab In-Charge",
};

const statusConfig: Record<string, { icon: React.ReactNode; class: string; label: string }> = {
  pending:    { icon: <Clock className="h-3.5 w-3.5" />, class: "status-pending",   label: "Pending" },
  verified:   { icon: <CheckCircle className="h-3.5 w-3.5" />, class: "status-verified", label: "Verified" },
  closed:     { icon: <XCircle className="h-3.5 w-3.5" />, class: "status-closed",   label: "Closed" },
  expired:    { icon: <AlertCircle className="h-3.5 w-3.5" />, class: "status-expired",  label: "Expired" },
};

export default function TokenQRCode({ 
  tokenData, 
  cryptoDetails, 
  showDetails = true 
}: TokenQRCodeProps) {
  const status     = statusConfig[tokenData.status] || statusConfig.pending;
  const officeCode = tokenData.office_code || tokenData.office_type || "Unknown";
  const officeName = officeLabels[officeCode] || officeCode;

  return (
    <div className="space-y-3 sm:space-y-4 max-w-md mx-auto w-full">
      {/* QR Code – responsive size */}
      <div className="flex justify-center">
        <div className="p-3 sm:p-4 bg-white rounded-xl shadow-sm border">
          <QRCodeSVG
            value={tokenData.qr_data}
            size={window.innerWidth < 640 ? 160 : 180} // or use responsive tailwind below
            // Alternative: use className instead of dynamic size
            // className="w-40 h-40 sm:w-44 sm:h-44 md:w-48 md:h-48"
            level="H"
            includeMargin={true}
          />
        </div>
      </div>

      {/* Token Info – tighter spacing */}
      <div className="text-center space-y-1.5">
        <p className="font-mono text-lg sm:text-xl font-bold tracking-tight">
          {tokenData.token_number}
        </p>

        <div className="flex items-center justify-center gap-2 flex-wrap">
          <Badge 
            className={`${status.class} text-xs sm:text-sm px-2.5 py-0.5`}
          >
            {status.icon}
            <span className="ml-1">{status.label}</span>
          </Badge>
          <Badge 
            variant="outline" 
            className="text-xs sm:text-sm px-2.5 py-0.5"
          >
            <Building className="h-3 w-3 mr-1" />
            {officeName}
          </Badge>
        </div>

        <p className="text-sm text-muted-foreground line-clamp-2">
          {tokenData.purpose}
        </p>

        <p className="text-xs text-muted-foreground/80">
          {new Date(tokenData.created_at).toLocaleString([], {
            dateStyle: "medium",
            timeStyle: "short"
          })}
        </p>
      </div>

      {/* Crypto Details – compact */}
      {showDetails && cryptoDetails && (
        <>
          <Separator className="my-2 sm:my-3" />

          <div className="space-y-2.5 text-xs">
            <p className="text-sm font-medium flex items-center gap-1.5">
              <QrCode className="h-4 w-4 text-primary" />
              QR Content (Encrypted + Signed)
            </p>

            <div className="grid gap-2">
              <DetailRow
                icon={<Key className="h-3 w-3 text-blue-500" />}
                label="Encrypted (AES-256-GCM)"
                value={cryptoDetails.encryptedData || "—"}
              />
              <DetailRow
                icon={<Hash className="h-3 w-3 text-amber-600" />}
                label="SHA-256 Hash"
                value={cryptoDetails.hash?.slice(0, 32) + "…" || "—"}
              />
              <DetailRow
                icon={<FileText className="h-3 w-3 text-green-600" />}
                label="Signature (RSA)"
                value={cryptoDetails.signature?.slice(0, 48) + "…" || "—"}
              />
              <DetailRow
                icon={<Key className="h-3 w-3 text-muted-foreground" />}
                label="IV"
                value={cryptoDetails.iv?.slice(0, 24) + "…" || "—"}
              />
            </div>

            <div className="p-2.5 bg-muted/40 rounded text-[11px] text-muted-foreground border">
              QR contains Base64-encoded encrypted data + signature
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function DetailRow({ 
  icon, 
  label, 
  value 
}: { 
  icon: React.ReactNode; 
  label: string; 
  value: string;
}) {
  return (
    <div className="p-2 bg-muted/30 rounded border border-border/40">
      <div className="flex items-center gap-1.5 mb-0.5">
        {icon}
        <span className="font-medium text-muted-foreground">{label}</span>
      </div>
      <p className="font-mono text-[10px] sm:text-[11px] break-all text-muted-foreground/90 leading-tight">
        {value}
      </p>
    </div>
  );
}