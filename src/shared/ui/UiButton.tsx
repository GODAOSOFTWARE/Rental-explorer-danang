import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { buttonPresets } from '@/src/shared/lib/presets/layout';

export interface UiButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'prefix'> {
  variant?: keyof typeof buttonPresets.variants;
  size?: keyof typeof buttonPresets.sizes;
  loading?: boolean;
  prefix?: ReactNode;
  suffix?: ReactNode;
}

export function UiButton({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  prefix,
  suffix,
  className = '',
  children,
  type = 'button',
  ...rest
}: UiButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${buttonPresets.base} ${buttonPresets.variants[variant]} ${buttonPresets.sizes[size]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : prefix}
      <span>{children}</span>
      {!loading && suffix}
    </button>
  );
}
