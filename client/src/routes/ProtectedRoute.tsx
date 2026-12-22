import type { ReactNode } from 'react';
import { FiLock } from 'react-icons/fi';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Button, Card, EmptyState, LoadingSpinner } from '../components/common';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/auth';

export interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ backgroundColor: 'var(--nb-bg)' }}>
        <LoadingSpinner label="Verifying secure session..." />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center p-4" style={{ backgroundColor: 'var(--nb-bg)' }}>
        <div style={{ maxWidth: 480, width: '100%' }}>
          <Card>
            <EmptyState
              icon={<FiLock size={24} />}
              title="Access Restricted"
              description="Your account does not have permission to view this page."
              action={
                <Link to="/dashboard" className="text-decoration-none">
                  <Button variant="navy">Return to Dashboard</Button>
                </Link>
              }
            />
          </Card>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
