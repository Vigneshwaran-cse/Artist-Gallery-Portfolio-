import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface EditorialModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClassName?: string;
  children: React.ReactNode;
}

export const EditorialModal: React.FC<EditorialModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClassName = 'max-w-3xl',
  children,
}) => {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#3A281F]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`relative w-full ${maxWidthClassName} max-h-[92vh] overflow-y-auto bg-[#F7F1E8] text-[#3A281F] border border-[#704638]/30 rounded-[2px] shadow-[0_28px_60px_-15px_rgba(38,25,19,0.45)]`}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 px-5 py-4 sm:px-7 sm:py-5 bg-[#F7F1E8]/95 border-b border-[#704638]/15">
          <div>
            {subtitle && (
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#A85F48] mb-0.5">
                {subtitle}
              </p>
            )}
            <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#3A281F] leading-tight">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-[#704638]/25 text-[#3A281F] hover:bg-[#E9DCCE] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5 sm:p-7">{children}</div>
      </div>
    </div>
  );
};
