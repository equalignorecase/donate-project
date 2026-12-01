'use client';

import React, { createContext, useContext } from 'react';
import type { ToastType, ConfirmOptions } from '@/app/components';

export interface AdminUser {
  id?: string;
  username: string;
  displayName?: string;
  role?: string;
}

export interface AdminContextType {
  showToast: (msg: string, type?: ToastType) => void;
  showConfirm: (options: ConfirmOptions) => Promise<boolean>;
  currentUser: AdminUser | null;
  setCurrentUser: React.Dispatch<React.SetStateAction<AdminUser | null>>;
  refreshCounts: () => void;
  donationCount: number;
  blacklistCount: number;
  handleUnauthorized: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export const AdminContext = createContext<AdminContextType>({
  showToast: () => {},
  showConfirm: async () => false,
  currentUser: null,
  setCurrentUser: () => {},
  refreshCounts: () => {},
  donationCount: 0,
  blacklistCount: 0,
  handleUnauthorized: () => {},
  theme: 'light',
  toggleTheme: () => {}
});

export const useAdmin = () => useContext(AdminContext);
