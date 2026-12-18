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
