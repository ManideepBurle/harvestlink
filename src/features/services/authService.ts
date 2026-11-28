import { AuthUser, UserRole } from '../types';

const CURRENT_USER_KEY = 'harvestlink_current_user_v1';
const USERS_REGISTRY_KEY = 'harvestlink_users_v1';

export interface LoginInput {
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  location?: string;
}

function readRegistry(): AuthUser[] {
  const raw = localStorage.getItem(USERS_REGISTRY_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as AuthUser[];
  } catch {
    return [];
  }
}

function writeRegistry(users: AuthUser[]): void {
  localStorage.setItem(USERS_REGISTRY_KEY, JSON.stringify(users));
}

export function getCurrentUser(): AuthUser | null {
  const raw = localStorage.getItem(CURRENT_USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function loginUser(input: LoginInput): AuthUser {
  const normalizedEmail = input.email.trim().toLowerCase();
  const registry = readRegistry();
  const existing = registry.find((u) => u.email.toLowerCase() === normalizedEmail);

  const user: AuthUser = {
    id: existing?.id ?? `user-${Date.now()}`,
    name: input.name.trim() || existing?.name || 'HarvestLink Member',
    email: normalizedEmail,
    role: input.role,
    phone: input.phone?.trim() ?? existing?.phone ?? '',
    location: input.location?.trim() ?? existing?.location ?? '',
  };

  const updatedRegistry = existing
    ? registry.map((u) => (u.id === user.id ? user : u))
    : [...registry, user];

  writeRegistry(updatedRegistry);
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  return user;
}

export function updateUserDetails(updates: Partial<Omit<AuthUser, 'id'>>): AuthUser | null {
  const current = getCurrentUser();
  if (!current) return null;

  const updated: AuthUser = {
    ...current,
    ...updates,
    email: updates.email ? updates.email.trim().toLowerCase() : current.email,
  };

  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(updated));

  const registry = readRegistry();
  const nextRegistry = registry.map((u) => (u.id === updated.id ? updated : u));
  writeRegistry(nextRegistry);

  return updated;
}

export function logoutUser(): void {
  localStorage.removeItem(CURRENT_USER_KEY);
}