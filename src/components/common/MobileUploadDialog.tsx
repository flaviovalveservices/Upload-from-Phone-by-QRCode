"use client";

import React, { useState, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Smartphone } from 'lucide-react';
import { MobileUploadQR, type MobileUploadQRProps } from '@/components/common/MobileUploadQR';

export interface MobileUploadDialogProps extends Omit<MobileUploadQRProps, 'className' | 'compact'> {
  trigger?: React.ReactNode;
  title?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  triggerDisabled?: boolean;
}

export function MobileUploadDialog({
  trigger,
  title = 'Upload from Phone',
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  triggerDisabled = false,
  ...qrProps
}: MobileUploadDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);

  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;
  const setIsOpen = isControlled
    ? (v: boolean) => controlledOnOpenChange?.(v)
    : setInternalOpen;

  const handleDocumentsTransferred = useCallback(
    (docs: import('@/types/mobile-upload').MobileUploadDocument[]) => {
      setIsOpen(false);
      qrProps.onDocumentsTransferred?.(docs);
    },
    [qrProps.onDocumentsTransferred, setIsOpen]
  );

  return (
    <>
      {trigger ? (
        <span
          onClick={() => {
            if (triggerDisabled) return;
            setIsOpen(true);
          }}
          className={triggerDisabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}
        >
          {trigger}
        </span>
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsOpen(true)}
          disabled={triggerDisabled}
          className="gap-1.5 text-xs"
        >
          <Smartphone className="w-3.5 h-3.5" />
          Upload from Phone
        </Button>
      )}

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[750px] w-[95vw] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Smartphone className="w-5 h-5" />
              {title}
            </DialogTitle>
          </DialogHeader>

          {isOpen && (
            <MobileUploadQR
              {...qrProps}
              onDocumentsTransferred={handleDocumentsTransferred}
              className="mt-2"
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
