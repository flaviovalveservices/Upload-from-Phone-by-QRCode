/**
 * Mobile Upload Types
 *
 * TypeScript types for QR-based mobile document upload system.
 * Used across the MobileUploadQR component, hooks, API routes, and mobile page.
 */

export type MobileUploadContextType = 'delivery' | 'valve' | 'general';
export type MobileUploadSessionStatus = 'active' | 'expired' | 'completed';

export interface MobileUploadSession {
  id: string;
  session_token: string;
  created_by?: string;
  context_type: MobileUploadContextType;
  context_id?: string;
  requested_fields?: RequestedField[];
  metadata?: Record<string, unknown>;
  expires_at: string;
  status: MobileUploadSessionStatus;
  created_at: string;
  updated_at: string;
}

export type MobileUploadDocumentStatus = 'pending' | 'approved' | 'rejected' | 'transferred';
export type MobileUploadDocumentType = 'po' | 'drawing' | 'spec' | 'photo' | 'certificate' | 'other';

export interface MobileUploadDocument {
  id: string;
  session_id: string;
  file_name: string;
  original_name: string;
  file_path?: string;
  file_id?: string;
  file_size?: number;
  mime_type?: string;
  document_type?: MobileUploadDocumentType;
  metadata?: Record<string, unknown>;
  status: MobileUploadDocumentStatus;
  transferred_at?: string;
  transferred_path?: string;
  uploaded_at: string;
  created_at: string;
  updated_at: string;
}

export interface RequestedField {
  name: string;
  label: string;
  type: 'text' | 'date' | 'select';
  required?: boolean;
  options?: string[];
}

export interface CreateSessionRequest {
  contextType: MobileUploadContextType;
  contextId?: string;
  requestedFields?: RequestedField[];
  metadata?: Record<string, unknown>;
}

export interface CreateSessionResponse {
  success: boolean;
  data?: {
    sessionId: string;
    sessionToken: string;
    qrCodeDataUrl: string;
    uploadUrl: string;
    expiresAt: string;
  };
  error?: string;
}

export interface ValidateTokenResponse {
  success: boolean;
  data?: {
    sessionId: string;
    contextType: MobileUploadContextType;
    contextId?: string;
    requestedFields: RequestedField[];
    expiresAt: string;
  };
  error?: string;
}

export interface UploadDocumentResponse {
  success: boolean;
  data?: MobileUploadDocument;
  error?: string;
}

export interface ListDocumentsResponse {
  success: boolean;
  data?: MobileUploadDocument[];
  error?: string;
}

export interface TransferDocumentsRequest {
  sessionId: string;
  targetCategory?: string;
  targetSubPath?: string;
}

export interface TransferDocumentsResponse {
  success: boolean;
  data?: {
    transferred: number;
    documents: MobileUploadDocument[];
  };
  error?: string;
}
