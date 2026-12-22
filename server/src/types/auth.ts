import type { UserRole } from '@prisma/client';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export interface SafeUserResponse {
  id: string;
  email: string;
  role: UserRole;
  status: string;
  lastLoginAt: Date | null;
  createdAt: Date;
  profile: {
    firstName: string;
    lastName: string;
    phone: string | null;
    kycStatus: string;
    preferredCurrency: string;
  } | null;
}
