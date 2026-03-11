"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import { authenticatedFetchJson } from '@/lib/api/fetch-helpers';
import { createClient } from '@/lib/supabase/browser';
import type {
  MobileUploadDocument,
  MobileUploadContextType,
  RequestedField,
  CreateSessionResponse,
  ListDocumentsResponse,
  TransferDocumentsResponse,
} from '@/types/mobile-upload';

export interface UseMobileUploadSessionOptions {
  contextType: MobileUploadContextType;
  contextId?: string;
  requestedFields?: RequestedField[];
  onDocumentReceived?: (doc: MobileUploadDocument) => void;
  autoStart?: boolean;
}

export interface UseMobileUploadSessionReturn {
  qrCodeUrl: string;
  uploadUrl: string;
  sessionId: string;
  documents: MobileUploadDocument[];
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  regenerateQR: () => Promise<void>;
  approveDocument: (docId: string) => Promise<void>;
  rejectDocument: (docId: string) => Promise<void>;
  transferDocuments: (targetCategory?: string, targetSubPath?: string) => Promise<TransferDocumentsResponse | null>;
}

const POLL_INTERVAL_MS = 3000;

export function useMobileUploadSession(options: UseMobileUploadSessionOptions): UseMobileUploadSessionReturn {
  const { contextType, contextId, requestedFields, onDocumentReceived, autoStart = true } = options;

  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [uploadUrl, setUploadUrl] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [documents, setDocuments] = useState<MobileUploadDocument[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const channelRef = useRef<any>(null);
  const knownDocIdsRef = useRef<Set<string>>(new Set());

  const fetchDocuments = useCallback(async (sid: string) => {
    try {
      const result = await authenticatedFetchJson<ListDocumentsResponse>(`/api/mobile-upload/documents/${sid}`);
      if (!result.success || !result.data) return;

      const docs = result.data;
      const newDocs: MobileUploadDocument[] = [];
      for (const doc of docs) {
        if (!knownDocIdsRef.current.has(doc.id)) {
          knownDocIdsRef.current.add(doc.id);
          newDocs.push(doc);
        }
      }
      setDocuments(docs);
      for (const doc of newDocs) onDocumentReceived?.(doc);
    } catch {
      // keep silent, polling will retry
    }
  }, [onDocumentReceived]);

  const stopListening = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (channelRef.current) {
      try {
        const supabase = createClient();
        (supabase as any).removeChannel(channelRef.current);
      } catch {
        // ignore
      }
      channelRef.current = null;
    }
    setIsConnected(false);
  }, []);

  const startListening = useCallback((sid: string) => {
    stopListening();
    setIsConnected(true);
    fetchDocuments(sid);
    pollTimerRef.current = setInterval(() => fetchDocuments(sid), POLL_INTERVAL_MS);

    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (supabaseUrl && supabaseKey) {
        const supabase = createClient();
        channelRef.current = (supabase as any)
          .channel(`mobile-upload-${sid}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'mobile_upload_documents',
              filter: `session_id=eq.${sid}`,
            },
            () => fetchDocuments(sid)
          )
          .subscribe();
      }
    } catch {
      // realtime optional
    }
  }, [fetchDocuments, stopListening]);

  const createSession = useCallback(async (): Promise<string | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await authenticatedFetchJson<CreateSessionResponse>('/api/mobile-upload/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType,
          contextId: contextId || undefined,
          requestedFields: requestedFields || [],
        }),
      });
      if (!result.success || !result.data) throw new Error(result.error || 'Failed to create session');
      setQrCodeUrl(result.data.qrCodeDataUrl);
      setUploadUrl(result.data.uploadUrl);
      setSessionId(result.data.sessionId);
      setDocuments([]);
      knownDocIdsRef.current = new Set();
      return result.data.sessionId;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create session');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [contextType, contextId, requestedFields]);

  const regenerateQR = useCallback(async () => {
    stopListening();
    const sid = await createSession();
    if (sid) startListening(sid);
  }, [createSession, startListening, stopListening]);

  const updateDocumentStatus = useCallback(async (docId: string, status: 'approved' | 'rejected') => {
    if (!sessionId) return;
    await authenticatedFetchJson(`/api/mobile-upload/documents/${sessionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ documentId: docId, status }),
    });
    setDocuments((prev) => prev.map((d) => (d.id === docId ? { ...d, status } : d)));
  }, [sessionId]);

  const approveDocument = useCallback((docId: string) => updateDocumentStatus(docId, 'approved'), [updateDocumentStatus]);
  const rejectDocument = useCallback((docId: string) => updateDocumentStatus(docId, 'rejected'), [updateDocumentStatus]);

  const transferDocuments = useCallback(async (targetCategory?: string, targetSubPath?: string) => {
    if (!sessionId) return null;
    try {
      const result = await authenticatedFetchJson<TransferDocumentsResponse>('/api/mobile-upload/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, targetCategory, targetSubPath }),
      });
      if (result.success) {
        setDocuments((prev) =>
          prev.map((d) => (d.status === 'pending' || d.status === 'approved' ? { ...d, status: 'transferred' } : d))
        );
      }
      return result;
    } catch {
      return null;
    }
  }, [sessionId]);

  useEffect(() => {
    if (!autoStart) return;
    let cancelled = false;
    (async () => {
      const sid = await createSession();
      if (!cancelled && sid) startListening(sid);
    })();
    return () => {
      cancelled = true;
      stopListening();
    };
  }, [autoStart, createSession, startListening, stopListening]);

  return {
    qrCodeUrl,
    uploadUrl,
    sessionId,
    documents,
    isConnected,
    isLoading,
    error,
    regenerateQR,
    approveDocument,
    rejectDocument,
    transferDocuments,
  };
}
