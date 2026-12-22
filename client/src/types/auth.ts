export type UserRole = 'CUSTOMER' | 'ADMIN';

export interface AuthUserProfile {
  firstName: string;
  lastName: string;
  phone: string | null;
  kycStatus: string;
  preferredCurrency: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  status: string;
  lastLoginAt: string | null;
  createdAt: string;
  profile: AuthUserProfile | null;
}

export interface AuthSessionResponse {
  user: AuthUser;
  accessToken: string;
}

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}
