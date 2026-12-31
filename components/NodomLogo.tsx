'use client';

import React from 'react';
import { Home, ShoppingCart } from 'lucide-react';

interface NodomLogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export function NodomLogo({ variant = 'dark', compact = false }: NodomLogoProps) {
  const textColor = variant === 'light' ? 'text-white' : 'text-[#064e28]';
  const markBg =
    variant === 'light'
      ? 'bg-[#ffc700] text-[#064e28]'
      : 'bg-[#00873e] text-white';

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap select-none">
      <div
        className={`relative w-9 h-9 rounded-lg flex items-center justify-center ${markBg}`}
        aria-hidden="true"
      >
        <Home className="w-5 h-5 stroke-[2.2]" />
        <ShoppingCart
          className={`w-3 h-3 absolute -bottom-1 -right-1 rounded-full p-0.5 ${
            variant === 'light'
              ? 'bg-[#064e28] text-[#ffc700]'
              : 'bg-[#ffc700] text-[#064e28]'
          }`}
        />
      </div>
      {!compact && (
        <span
          className={`text-xl font-extrabold tracking-tight leading-none ${textColor}`}
        >
          NODOM
        </span>
      )}
    </div>
  );
}
