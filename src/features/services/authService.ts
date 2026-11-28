import type { AuthUser, UserRole } from '../types'

const CURRENT_USER_KEY = 'harvestlink_current_user_v1'
const USERS_REGISTRY_KEY = 'harvestlink_users_v1'

export interface LoginInput {
  name: string
  email: string
  role: UserRole
  phone?: string
  location?: string
  farmName?: string
}

function readRegistry(): AuthUser[] {
  const raw = localStorage.getItem(USERS_REGISTRY_KEY)
  if (raw === null) return []
  const users: unknown = JSON.parse(raw)
  if (!Array.isArray(users)) {
    throw new Error('Saved user details are invalid. Clear HarvestLink user data and try again.')
  }
  return users as AuthUser[]
}

function writeRegistry(users: AuthUser[]): void {
  localStorage.setItem(USERS_REGISTRY_KEY, JSON.stringify(users))
}

function createUserId(): string {
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return `user-${id}`
}

export function getCurrentUser(): AuthUser | null {
  const raw = localStorage.getItem(CURRENT_USER_KEY)
  if (raw === null) return null
  const user: unknown = JSON.parse(raw)
  if (!user || typeof user !== 'object' ||
      !('id' in user) || !('name' in user) || !('email' in user) || !('role' in user)) {
    throw new Error('Saved account details are invalid. Please sign in again.')
  }
  return user as AuthUser
}

function normalizeInput(input: LoginInput): LoginInput {
  const name = input.name.trim()
  const email = input.email.trim().toLowerCase()
  if (!name) throw new Error('Enter your name.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.')
  return {
    ...input,
    name,
    email,
    phone: input.phone?.trim() ?? '',
    location: input.location?.trim() ?? '',
    farmName: input.farmName?.trim() ?? '',
  }
}

export function loginUser(input: LoginInput): AuthUser {
  const normalized = normalizeInput(input)
  const registry = readRegistry()
  const existing = registry.find((user) => user.email.toLowerCase() === normalized.email)
  const user: AuthUser = {
    id: existing?.id ?? createUserId(),
    name: normalized.name,
    email: normalized.email,
    role: normalized.role,
    phone: normalized.phone,
    location: normalized.location,
  }

  writeRegistry(existing
    ? registry.map((item) => item.id === existing.id ? user : item)
    : [...registry, user])
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user))
  return user
}

export function updateUserDetails(updates: Partial<Omit<AuthUser, 'id'>>): AuthUser | null {
  const current = getCurrentUser()
  if (!current) return null

  const updated = normalizeInput({
    name: updates.name ?? current.name,
    email: updates.email ?? current.email,
    role: updates.role ?? current.role,
    phone: updates.phone ?? current.phone,
    location: updates.location ?? current.location,
    farmName: updates.farmName ?? current.farmName,
  })
  const registry = readRegistry()
  const emailInUse = registry.some((user) =>
    user.id !== current.id && user.email.toLowerCase() === updated.email,
  )
  if (emailInUse) throw new Error('An account already uses that email address.')

  const user: AuthUser = { ...current, ...updated }
  writeRegistry(registry.some((item) => item.id === user.id)
    ? registry.map((item) => item.id === user.id ? user : item)
    : [...registry, user])
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user))
  return user
}

export function logoutUser(): void {
  localStorage.removeItem(CURRENT_USER_KEY)
}
