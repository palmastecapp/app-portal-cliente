export type PortalRole = 'admin' | 'client';

export interface UserProfile {
  id: string;
  code?: string | number;
  name: string;
  document?: string;
  login?: string;
  role?: PortalRole;
  activeRole?: PortalRole;
  availableRoles?: PortalRole[];
  preferredRole?: PortalRole | null;
  avatarUrl?: string | null;
  email?: string;
  phone?: string;
  groupCode?: number;
  groupName?: string;
  primeiroAcesso?: boolean;
  trocaObrigatoria?: boolean;
}

export interface ClientAccount {
  id: string;
  code?: string | number;
  tradeName: string;
  legalName: string;
  document?: string;
  type?: 'client' | 'group';
  groupCode?: number;
  groupName?: string;
  totalMembers?: number;
  avatarUrl?: string | null;
  isMain?: boolean;
  isDefault?: boolean;
}

export interface RoleSelectionPending {
  requiresRoleSelection: true;
  roleSelectionToken: string;
  availableRoles: PortalRole[];
  userPreview: {
    fullName: string;
    email: string;
    username?: string | null;
    customerName?: string | null;
    customerCode?: string | null;
    customerDocument?: string | null;
  };
}

export interface LoginResponse {
  requiresRoleSelection?: false;
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  expiresIn: number;
  user: UserProfile;
  accounts: ClientAccount[];
}

export type LoginResult = LoginResponse | RoleSelectionPending;

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordResponse {
  success: boolean;
  message: string;
  requiresRoleSelection?: boolean;
  roleSelectionToken?: string;
  availableRoles?: PortalRole[];
  userPreview?: RoleSelectionPending['userPreview'];
}
