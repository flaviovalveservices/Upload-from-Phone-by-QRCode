"use client";

import React, { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Camera, Upload, CheckCircle2, AlertCircle, Loader2, X, Smartphone } from 'lucide-react';
import type { RequestedField, MobileUploadContextType, MobileUploadDocumentType } from '@/types/mobile-upload';

export const dynamic = 'force-dynamic';

const DOCUMENT_TYPES: { value: MobileUploadDocumentType; label: string }[] = [
  { value: 'photo', label: 'Photo' },
  { value: 'po', label: 'Purchase Order' },
  { value: 'drawing', label: 'Drawing' },
  { value: 'spec', label: 'Specification' },
  { value: 'certificate', label: 'Certificate' },
  { value: 'other', label: 'Other' },
];

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default function MobileUploadPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen"><Loader2 className="w-8 h-8 animate-spin" /></div>}>
      <MobileUploadContent />
    </Suspense>
  );
}

function MobileUploadContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [contextType, setContextType] = useState<MobileUploadContextType>('general');
  const [requestedFields, setRequestedFields] = useState<RequestedField[]>([]);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState<MobileUploadDocumentType>('photo');
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadCount, setUploadCount] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!token) {
      setSessionError('No session token provided. Please scan a valid QR code.');
      setSessionLoading(false);
      return;
    }
    (async () => {
      try {
        const res = await fetch(`/api/mobile-upload/session?token=${encodeURIComponent(token)}`);
        const result = await res.json();
        if (!result.success) {
          setSessionError(result.error || 'Invalid or expired session');
          return;
        }
        setSessionId(result.data.sessionId);
        setContextType(result.data.contextType);
        setRequestedFields(result.data.requestedFields || []);
      } catch {
        setSessionError('Failed to validate session. Please try again.');
      } finally {
        setSessionLoading(false);
      }
    })();
  }, [token]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      setUploadError(`File is too large (max ${MAX_FILE_SIZE / 1024 / 1024}MB)`);
      return;
    }
    setSelectedFile(file);
    setUploadError(null);
    setUploadSuccess(false);
  }, []);

  const clearFile = useCallback(() => {
    setSelectedFile(null);
    setUploadError(null);
    setUploadSuccess(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  }, []);

  const handleUpload = useCallback(async () => {
    if (!selectedFile || !token) return;
    setUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('sessionToken', token);
      formData.append('documentType', documentType);

      const metadata: Record<string, string> = {};
      for (const field of requestedFields) {
        if (fieldValues[field.name]) metadata[field.name] = fieldValues[field.name];
      }
      if (Object.keys(metadata).length > 0) formData.append('metadata', JSON.stringify(metadata));

      const res = await fetch('/api/mobile-upload/upload', { method: 'POST', body: formData });
      const result = await res.json();
      if (!result.success) throw new Error(result.error || 'Upload failed');
      setUploadSuccess(true);
      setUploadCount((c) => c + 1);
      clearFile();
      setFieldValues({});
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [selectedFile, token, documentType, requestedFields, fieldValues, clearFile]);

  if (sessionLoading) {
    return <div className="flex items-center justify-center min-h-screen"><Loader2 className="w-10 h-10 animate-spin" /></div>;
  }
  if (sessionError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-6 text-center">
        <AlertCircle className="w-8 h-8 text-red-500" />
        <h1 className="text-lg font-semibold">Session Error</h1>
        <p className="text-sm text-gray-500">{sessionError}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-[#0068ff]" />
          <h1 className="text-base font-semibold">Document Upload</h1>
        </div>
        <p className="text-[10px] text-gray-500 mt-1">Session: {sessionId || '-'} | Context: {contextType}</p>
      </header>

      <main className="flex-1 p-4 space-y-5">
        {uploadSuccess && (
          <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            <p className="text-sm text-green-700">Upload successful</p>
            <button onClick={() => setUploadSuccess(false)} className="ml-auto"><X className="w-4 h-4" /></button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <label htmlFor="camera-input" className="flex flex-col items-center justify-center gap-2 p-5 border-2 border-dashed rounded-xl cursor-pointer">
            <Camera className="w-7 h-7" />
            <span className="text-xs font-medium">Take Photo</span>
          </label>
          <input id="camera-input" ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleFileChange} className="hidden" />

          <label htmlFor="file-input" className="flex flex-col items-center justify-center gap-2 p-5 border-2 border-dashed rounded-xl cursor-pointer">
            <Upload className="w-7 h-7" />
            <span className="text-xs font-medium">Choose File</span>
          </label>
          <input id="file-input" ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.heic,.heif,.doc,.docx,.xls,.xlsx,.csv,.txt" onChange={handleFileChange} className="hidden" />
        </div>

        {selectedFile && (
          <div className="bg-white rounded-xl border p-4 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm truncate">{selectedFile.name}</p>
              <button onClick={clearFile}><X className="w-4 h-4" /></button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">Document Type</label>
              <div className="grid grid-cols-3 gap-1.5">
                {DOCUMENT_TYPES.map((dt) => (
                  <button
                    key={dt.value}
                    onClick={() => setDocumentType(dt.value)}
                    className={`px-2 py-1.5 rounded-md text-xs ${documentType === dt.value ? 'bg-[#0068ff] text-white' : 'bg-gray-100'}`}
                  >
                    {dt.label}
                  </button>
                ))}
              </div>
            </div>

            {requestedFields.map((field) => (
              <div key={field.name} className="space-y-1">
                <label className="text-xs font-medium">{field.label}</label>
                <input
                  type={field.type === 'date' ? 'date' : 'text'}
                  value={fieldValues[field.name] || ''}
                  onChange={(e) => setFieldValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
                  className="w-full h-9 px-3 text-sm border rounded-md"
                />
              </div>
            ))}

            {uploadError && (
              <div className="flex items-center gap-2 p-2 bg-red-50 border border-red-200 rounded-md">
                <AlertCircle className="w-4 h-4 text-red-500" />
                <p className="text-xs text-red-600">{uploadError}</p>
              </div>
            )}

            <button
              onClick={handleUpload}
              disabled={uploading}
              className="w-full flex items-center justify-center gap-2 h-11 bg-[#0068ff] text-white rounded-lg font-medium text-sm"
            >
              {uploading ? <><Loader2 className="w-4 h-4 animate-spin" /> Uploading...</> : <><Upload className="w-4 h-4" /> Upload Document</>}
            </button>
          </div>
        )}

        {!selectedFile && uploadCount > 0 && (
          <div className="text-center text-sm text-gray-600">{uploadCount} document(s) uploaded</div>
        )}
      </main>
    </div>
  );
}
