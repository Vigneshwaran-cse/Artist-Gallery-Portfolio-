import React from 'react';

interface FieldWrapperProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}

export const FieldWrapper: React.FC<FieldWrapperProps> = ({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}) => (
  <div className="space-y-1.5">
    <label
      htmlFor={htmlFor}
      className="block text-xs font-medium uppercase tracking-[0.08em] text-[#3A281F]"
    >
      {label}
      {required && <span className="ml-1 text-[#A85F48]">*</span>}
    </label>
    {children}
    {hint && !error && <p className="text-xs text-[#704638]/85">{hint}</p>}
    {error && (
      <p role="alert" className="text-xs font-medium text-[#8C2F26]">
        {error}
      </p>
    )}
  </div>
);

const BASE_INPUT_CLASS =
  'w-full bg-[#FBF7F0] text-[#3A281F] placeholder-[#704638]/55 border border-[#704638]/30 rounded-[2px] px-3.5 py-2.5 text-sm transition-colors focus:outline-none focus:border-[#A85F48] focus:ring-1 focus:ring-[#A85F48] disabled:opacity-60';

export const StudioInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className = '', ...props }, ref) => (
  <input ref={ref} className={`${BASE_INPUT_CLASS} min-h-[44px] ${className}`} {...props} />
));
StudioInput.displayName = 'StudioInput';

export const StudioTextarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className = '', ...props }, ref) => (
  <textarea ref={ref} className={`${BASE_INPUT_CLASS} min-h-[112px] resize-y ${className}`} {...props} />
));
StudioTextarea.displayName = 'StudioTextarea';

export const StudioSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className = '', children, ...props }, ref) => (
  <select ref={ref} className={`${BASE_INPUT_CLASS} min-h-[44px] ${className}`} {...props}>
    {children}
  </select>
));
StudioSelect.displayName = 'StudioSelect';
