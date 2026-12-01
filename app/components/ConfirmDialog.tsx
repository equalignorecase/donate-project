'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, HelpCircle, X } from 'lucide-react';

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

export interface ConfirmDialogProps {
  open: boolean;
  options: ConfirmOptions | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  options,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onCancel]);

  if (!open || !options) return null;

  const isDanger = Boolean(options.danger);

  return (
    <div
      className="admin-confirm-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        className="admin-confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-confirm-title"
        aria-describedby="admin-confirm-message"
      >
        <button
          type="button"
          className="admin-confirm-close"
          onClick={onCancel}
          aria-label="ปิดหน้าต่างยืนยัน"
        >
          <X size={16} />
        </button>
        <div className={`admin-confirm-icon ${isDanger ? 'is-danger' : ''}`}>
          {isDanger ? <AlertTriangle size={22} /> : <HelpCircle size={22} />}
        </div>
        <h3 id="admin-confirm-title" className="admin-confirm-title">
          {options.title || 'ยืนยันการทำรายการ'}
        </h3>
        <p id="admin-confirm-message" className="admin-confirm-message">
          {options.message}
        </p>
        <div className="admin-confirm-actions">
          <button type="button" className="admin-confirm-btn cancel" onClick={onCancel}>
            {options.cancelText || 'ยกเลิก'}
          </button>
          <button
            type="button"
            className={`admin-confirm-btn ${isDanger ? 'danger' : 'confirm'}`}
            onClick={onConfirm}
            autoFocus
          >
            {options.confirmText || 'ยืนยัน'}
          </button>
        </div>
      </div>
    </div>
  );
}
