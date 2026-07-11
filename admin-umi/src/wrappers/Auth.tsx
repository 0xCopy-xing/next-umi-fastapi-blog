import type { ReactNode } from 'react';
import { Navigate } from '@/utils/router';

export default function AuthWrapper({ children }: { children: ReactNode }) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('hzj_admin_token') : '';
  if (!token) return <Navigate to="/login" />;
  return <>{children}</>;
}
