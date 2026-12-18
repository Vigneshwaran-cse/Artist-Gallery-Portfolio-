import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export const BotanicalDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center justify-center gap-4 ${className}`} aria-hidden="true">
    <span className="h-px flex-1 max-w-[120px] bg-[#704638]/25" />
    <svg
      width="26"
      height="18"
      viewBox="0 0 26 18"
      fill="none"
      className="text-[#704638]/55 shrink-0"
    >
      <path
        d="M13 16V4M13 9C10 9 7.5 6.8 6.5 3.5C9.8 3.2 12.2 5.4 13 9ZM13 11C16 11 18.5 8.8 19.5 5.5C16.2 5.2 13.8 7.4 13 11ZM13 3.5C12.2 1.8 13 1 13 1C13 1 13.8 1.8 13 3.5Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
    <span className="h-px flex-1 max-w-[120px] bg-[#704638]/25" />
  </div>
);

export const StudioSpinner: React.FC<{ label?: string; className?: string }> = ({
  label = 'Loading',
  className = '',
}) => (
  <div className={`flex flex-col items-center justify-center py-12 gap-3 ${className}`}>
    <div
      aria-hidden="true"
      className="h-7 w-7 animate-spin rounded-full border-2 border-[#A85F48] border-t-transparent"
    />
    <p className="text-xs uppercase tracking-[0.14em] text-[#704638]">{label}</p>
  </div>
);

export const StudioNotice: React.FC<{
  tone?: 'error' | 'success' | 'info';
  title?: string;
  message: string;
  action?: React.ReactNode;
  className?: string;
}> = ({ tone = 'info', title, message, action, className = '' }) => {
  const styles =
    tone === 'error'
      ? 'bg-[#F8ECE9] border-[#8C2F26]/35 text-[#5E211D]'
      : tone === 'success'
        ? 'bg-[#EDF2EA] border-[#89917A]/50 text-[#28382D]'
        : 'bg-[#F3EBDD] border-[#704638]/25 text-[#3A281F]';

  const Icon =
    tone === 'error' ? AlertCircle : tone === 'success' ? CheckCircle2 : Info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border rounded-[2px] px-4 py-3 text-sm ${styles} ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="h-4 w-4 mt-0.5 shrink-0" />
        <div>
          {title && <p className="font-medium">{title}</p>}
          <p className="leading-relaxed">{message}</p>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};

export const EditorialEmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}> = ({ title, description, action, className = '' }) => (
  <div
    className={`border border-[#704638]/20 bg-[#F3EBDD]/60 px-6 py-12 text-center rounded-[2px] ${className}`}
  >
    <BotanicalDivider className="mb-4" />
    <h3 className="font-serif text-2xl text-[#3A281F] mb-2">{title}</h3>
    <p className="max-w-md mx-auto text-sm text-[#704638] leading-relaxed mb-6">
      {description}
    </p>
    {action}
  </div>
);
