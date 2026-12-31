'use client';

import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { IMAGE_PATHS } from '@/lib/nodomTypes';

interface MediaImageProps {
  imageKey: string;
  alt: string;
  className?: string;
}

export function MediaImage({
  imageKey,
  alt,
  className = 'w-full h-full object-cover',
}: MediaImageProps) {
  const [failed, setFailed] = useState(false);
  const src = IMAGE_PATHS[imageKey] || IMAGE_PATHS.faucet;

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#e7f0ea] to-[#d7e5dc] text-[#42544b] p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-6 h-6 mb-1 opacity-60" />
        <span className="text-xs font-medium text-center truncate max-w-full">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
