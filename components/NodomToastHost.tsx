'use client';

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, X } from 'lucide-react';
import { useNodom } from '@/components/NodomProvider';

export function NodomToastHost() {
  const { toast, dismissToast } = useNodom();

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.18 }}
          className="fixed bottom-5 right-5 z-50 bg-[#064e28] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 max-w-sm border border-white/10"
          role="status"
        >
          <CheckCircle2 className="w-4 h-4 text-[#ffc700] shrink-0" />
          <span className="text-xs font-medium">{toast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            className="ml-1 p-0.5 hover:bg-white/10 rounded cursor-pointer"
            aria-label="Fermer la notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
