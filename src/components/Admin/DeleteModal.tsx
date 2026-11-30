'use client';

import { useEffect } from 'react';
import { Trash2, X, Loader2 } from 'lucide-react';

interface DeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  itemName: string;
  loading?: boolean;
}

export default function DeleteModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  itemName,
  loading,
}: DeleteModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/75"
      onClick={() => {
        if (!loading) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
        aria-describedby="delete-modal-desc"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-[#151517] border border-[#27272a] rounded-[8px] p-6 text-[#f1eee9]"
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#27272a]">
          <div className="flex items-center gap-3 min-w-0">
            <span
              aria-hidden="true"
              className="w-9 h-9 rounded-[6px] bg-[#2a1215] border border-[#7f1d1d] flex items-center justify-center text-[#f87171] shrink-0"
            >
              <Trash2 size={16} />
            </span>
            <h3
              id="delete-modal-title"
              className="text-base font-semibold text-[#f1eee9] truncate"
            >
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close dialog"
            className="flex h-9 w-9 -mr-1 -mt-1 items-center justify-center rounded-[6px] text-[#a1a1aa] hover:text-[#f1eee9] hover:bg-[#1c1c1f] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <p
          id="delete-modal-desc"
          className="py-5 text-sm text-[#a1a1aa] leading-relaxed"
        >
          Are you sure you want to delete{' '}
          <span className="text-[#f1eee9] font-medium">&ldquo;{itemName}&rdquo;</span>?
          This action cannot be undone.
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="min-h-[42px] px-4 py-2 rounded-[6px] bg-[#1c1c1f] border border-[#2e2e32] text-xs font-medium text-[#d4d4d8] hover:text-[#f1eee9] hover:bg-[#27272a] transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="min-h-[42px] px-4 py-2 rounded-[6px] bg-[#dc2626] text-white text-xs font-semibold hover:bg-[#ef4444] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
            <span>{loading ? 'Deleting...' : 'Delete'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
