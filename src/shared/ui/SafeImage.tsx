import { useState } from 'react';
import { Building2 } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  onClick?: () => void;
}

export function SafeImage({ src, alt, className = '', onClick }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-200/70 to-blue-50 text-slate-500 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
        onClick={onClick}
      >
        <Building2 className="w-7 h-7 mb-2 opacity-60" />
        <span className="text-xs font-medium leading-snug max-w-[200px]">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      onClick={onClick}
      className={className}
    />
  );
}
