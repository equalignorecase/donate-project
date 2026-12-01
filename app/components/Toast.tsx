'use client';

import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastProps {
  message: string | null;
  type?: ToastType;
  onClose?: () => void;
  className?: string;
}

const ICONS: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 size={18} aria-hidden="true" />,
  error: <AlertCircle size={18} aria-hidden="true" />,
  warning: <AlertTriangle size={18} aria-hidden="true" />,
  info: <Info size={18} aria-hidden="true" />,
};

export default function Toast({
  message,
  type = 'success',
  onClose,
  className = '',
}: ToastProps) {
  if (!message) return null;

  return (
    <div
      className={`admin-toast admin-toast-${type} ${className}`}
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
    >
      <span className="admin-toast-icon">{ICONS[type]}</span>
      <span className="admin-toast-message">{message}</span>
      {onClose && (
        <button
          type="button"
          className="admin-toast-close"
          onClick={onClose}
          aria-label="ปิดการแจ้งเตือน"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}
