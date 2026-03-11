import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Upload Documents - Valve Services',
  description: 'Upload documents from your mobile device',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function MobileUploadLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f8fafc] to-[#f1f5f9]">
      {children}
    </div>
  );
}
