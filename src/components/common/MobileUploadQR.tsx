"use client";

import React, { useCallback, useMemo, useState } from 'react';
import { Copy, RefreshCw, Smartphone, FileText, Loader2, ArrowRightLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { useMobileUploadSession, type UseMobileUploadSessionOptions } from '@/hooks/useMobileUploadSession';
import type { MobileUploadDocument, RequestedField, MobileUploadContextType } from '@/types/mobile-upload';

export interface MobileUploadQRProps {
  contextType: MobileUploadContextType;
  contextId?: string;
  requestedFields?: RequestedField[];
  onDocumentReceived?: (doc: MobileUploadDocument) => void;
  onDocumentsTransferred?: (docs: MobileUploadDocument[]) => void;
  className?: string;
  compact?: boolean;
}

export function MobileUploadQR({
  contextType,
  contextId,
  requestedFields,
  onDocumentReceived,
  onDocumentsTransferred,
  className = '',
  compact = false,
}: MobileUploadQRProps) {
  const opts: UseMobileUploadSessionOptions = useMemo(() => ({
    contextType,
    contextId,
    requestedFields,
    onDocumentReceived,
  }), [contextType, contextId, requestedFields, onDocumentReceived]);

  const {
    qrCodeUrl,
    uploadUrl,
    documents,
    isConnected,
    isLoading,
    error,
    regenerateQR,
    transferDocuments,
  } = useMobileUploadSession(opts);

  const [isTransferring, setIsTransferring] = useState(false);

  const handleCopyLink = useCallback(async () => {
    if (!uploadUrl) return;
    await navigator.clipboard.writeText(uploadUrl);
    toast.success('Link copied to clipboard');
  }, [uploadUrl]);

  const handleTransfer = useCallback(async () => {
    setIsTransferring(true);
    try {
      const result = await transferDocuments();
      if (result?.success && result.data) {
        toast.success(`${result.data.transferred} document(s) transferred`);
        onDocumentsTransferred?.(result.data.documents as MobileUploadDocument[]);
      } else {
        toast.error('Transfer failed');
      }
    } catch {
      toast.error('Transfer failed');
    } finally {
      setIsTransferring(false);
    }
  }, [transferDocuments, onDocumentsTransferred]);

  const qrSize = compact ? 180 : 250;
  const transferableCount = documents.filter((d) => d.status === 'pending' || d.status === 'approved').length;

  return (
    <div className={`relative flex flex-col lg:flex-row gap-6 ${className}`}>
      <div className="flex flex-col items-center gap-4 lg:min-w-[280px]">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Smartphone className="w-4 h-4" />
          <span>Scan to upload from phone</span>
        </div>

        <div className="bg-white rounded-xl border p-4 shadow-sm">
          {isLoading ? (
            <div className="flex items-center justify-center" style={{ width: qrSize, height: qrSize }}>
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : qrCodeUrl ? (
            <img src={qrCodeUrl} alt="Scan QR code to upload documents" width={qrSize} height={qrSize} className="block" />
          ) : (
            <div className="flex items-center justify-center text-xs text-gray-500" style={{ width: qrSize, height: qrSize }}>
              QR unavailable
            </div>
          )}
        </div>

        {error && <p className="text-xs text-red-500 text-center max-w-[250px]">{error}</p>}

        <div className="flex flex-wrap items-center justify-center gap-2 w-full max-w-[280px]">
          <Button variant="outline" size="sm" onClick={handleCopyLink} disabled={!uploadUrl} className="gap-1.5 text-xs">
            <Copy className="w-3.5 h-3.5" />
            Copy Link
          </Button>
          <Button variant="outline" size="sm" onClick={regenerateQR} disabled={isLoading} className="gap-1.5 text-xs">
            <RefreshCw className="w-3.5 h-3.5" />
            New QR
          </Button>
        </div>

        {!compact && (
          <div className="text-[11px] text-gray-500 text-center space-y-1 max-w-[250px]">
            <p>Scan the QR code or copy the link to open on your phone.</p>
            <p>Your phone must be on the same network as this computer.</p>
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0 overflow-hidden flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Uploaded Documents ({documents.length})
          </h3>
          <span className={`text-[10px] ${isConnected ? 'text-green-600' : 'text-gray-400'}`}>
            {isConnected ? 'Live' : 'Offline'}
          </span>
        </div>

        <div className="flex-1 min-h-0">
          {documents.length === 0 ? (
            <div className="flex items-center justify-center py-10 text-gray-500 border-2 border-dashed rounded-lg">
              Waiting for uploads...
            </div>
          ) : (
            <ScrollArea className={compact ? 'max-h-[240px]' : 'max-h-[320px]'}>
              <div className="space-y-2 pr-2">
                {documents.map((doc) => (
                  <div key={doc.id} className="flex items-center gap-3 p-2.5 bg-white border rounded-lg">
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-medium truncate block">{doc.original_name}</span>
                      <span className="text-[10px] text-gray-500">{doc.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>

        {transferableCount > 0 && (
          <Button
            onClick={handleTransfer}
            disabled={isTransferring}
            className="w-full mt-4 gap-2 bg-[#0068ff] hover:bg-[#0058dd] text-white"
          >
            {isTransferring ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Transferring...
              </>
            ) : (
              <>
                <ArrowRightLeft className="w-4 h-4" />
                Confirm & Transfer ({transferableCount})
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
