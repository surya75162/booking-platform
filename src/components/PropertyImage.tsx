import { useState } from 'react';
import { Building2 } from 'lucide-react';

interface PropertyImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
  priority?: boolean;
}

export function PropertyImage({
  src,
  alt,
  title,
  className = 'h-full w-full object-cover',
  priority = false,
}: PropertyImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#14243A]/10 p-6 text-center text-[#14243A]/70">
        <Building2 className="mb-2 h-8 w-8 text-[#C5A46D]" />
        {title && <p className="font-serif text-sm font-medium text-[#14243A]">{title}</p>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
