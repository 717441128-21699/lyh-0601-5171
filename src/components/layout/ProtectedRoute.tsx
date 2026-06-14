import { useEffect, ReactNode } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/useAuthStore';
import type { UserRole } from '../../../shared/index.js';

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

const ROLE_ROUTE_PERMISSIONS: Record<string, UserRole[]> = {
  '/dashboard': ['accelerator_physicist', 'fel_physicist', 'experiment_lead', 'chief_scientist', 'admin'],
  '/simulations': ['accelerator_physicist', 'fel_physicist', 'experiment_lead', 'chief_scientist', 'admin'],
  '/simulations/new': ['accelerator_physicist', 'fel_physicist', 'chief_scientist', 'admin'],
  '/approvals': ['accelerator_physicist', 'experiment_lead', 'chief_scientist', 'admin'],
  '/alerts': ['accelerator_physicist', 'fel_physicist', 'chief_scientist', 'admin'],
  '/recommendations': ['accelerator_physicist', 'fel_physicist', 'chief_scientist', 'admin'],
  '/export': ['fel_physicist', 'experiment_lead', 'chief_scientist', 'admin'],
  '/settings': ['chief_scientist', 'admin'],
  '/users': ['admin'],
};

function hasRoutePermission(path: string, userRole: UserRole): boolean {
  for (const [route, roles] of Object.entries(ROLE_ROUTE_PERMISSIONS)) {
    if (path === route || path.startsWith(`${route}/`)) {
      return roles.includes(userRole);
    }
  }
  return true;
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user, getCurrentUser } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token && !user) {
      getCurrentUser();
    }
  }, [user, getCurrentUser]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#0F172A]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-[#0EA5E9] border-t-transparent rounded-full animate-spin" />
          <span className="text-[#94A3B8] text-sm">加载中...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user) {
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      return <Navigate to="/dashboard" replace />;
    }

    if (!hasRoutePermission(location.pathname, user.role)) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <>{children}</>;
}
