import React from 'react';

export interface StudioButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'forest' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

const VARIANT_CLASSES: Record<NonNullable<StudioButtonProps['variant']>, string> = {
  primary:
    'bg-[#A85F48] text-[#F7F1E8] border border-[#A85F48] hover:bg-[#704638] hover:border-[#704638] focus-visible:ring-[#A85F48]',
  secondary:
    'bg-transparent text-[#3A281F] border border-[#704638]/45 hover:bg-[#F3EBDD] hover:border-[#3A281F] focus-visible:ring-[#704638]',
  forest:
    'bg-[#28382D] text-[#F7F1E8] border border-[#28382D] hover:bg-[#1E2B22] focus-visible:ring-[#89917A]',
  ghost:
    'bg-transparent text-[#3A281F] border border-transparent hover:bg-[#E9DCCE]/60 focus-visible:ring-[#704638]',
  danger:
    'bg-[#7D2E28] text-[#F7F1E8] border border-[#7D2E28] hover:bg-[#5E211D] focus-visible:ring-[#7D2E28]',
};

const SIZE_CLASSES: Record<NonNullable<StudioButtonProps['size']>, string> = {
  sm: 'px-3.5 py-2 text-xs tracking-[0.08em]',
  md: 'px-5 py-2.5 text-sm tracking-[0.06em]',
  lg: 'px-7 py-3.5 text-sm tracking-[0.08em]',
};

export const StudioButton: React.FC<StudioButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}) => {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium uppercase rounded-[2px] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F1E8] disabled:opacity-50 disabled:cursor-not-allowed min-h-[40px] ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
};

export interface GoogleAuthButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
  loading?: boolean;
}

export const GoogleAuthButton: React.FC<GoogleAuthButtonProps> = ({
  label = 'Continue with Google',
  loading = false,
  disabled,
  className = '',
  type = 'button',
  ...props
}) => {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex w-full items-center justify-center gap-2.5 px-4 py-2.5 min-h-[42px] rounded-[2px] border border-[#704638]/30 bg-[#FBF8F3] text-[#3A281F] text-sm font-medium tracking-[0.02em] transition-colors duration-200 hover:bg-[#F3EBDD] hover:border-[#3A281F]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A85F48] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F1E8] disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-[#704638] border-t-transparent"
        />
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-4 w-4 shrink-0"
        >
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
      )}
      <span>{label}</span>
    </button>
  );
};
