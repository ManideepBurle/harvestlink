import type { AuthUser, UserRole } from '../types'
import { supabase } from './supabaseClient'

export interface SignupProfileInput {
  name: string
  email: string
  role: UserRole
  phone?: string
  location?: string
  farmName?: string
  bio?: string
}

export class AccountProfileMissingError extends Error {
  constructor() {
    super('Your account needs a profile before you can continue.')
    this.name = 'AccountProfileMissingError'
  }
}

function normalizeEmail(email: string): string {
  const normalized = email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new Error('Enter a valid email address.')
  }
  return normalized
}

async function saveProfile(userId: string, input: SignupProfileInput): Promise<AuthUser> {
  const email = normalizeEmail(input.email)
  const name = input.name.trim()
  const location = input.location?.trim() || null
  if (!name) throw new Error('Enter your name.')

  const { error: profileError } = await supabase.from('profiles').upsert(
    {
      id: userId,
      email,
      email_verified: false,
      full_name: name,
      role: input.role,
      phone: input.phone?.trim() || null,
      location,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  )
  if (profileError) throw new Error(profileError.message)

  const farmName = input.farmName?.trim() || `${name}'s Farm`
  if (input.role === 'farmer') {
    const { error: farmerError } = await supabase.from('farmers').upsert(
      {
        profile_id: userId,
        farm_name: farmName,
        location: location || 'Local Region',
        bio: input.bio?.trim() || '',
      },
      { onConflict: 'profile_id' },
    )
    if (farmerError) throw new Error(farmerError.message)
  }

  return {
    id: userId,
    name,
    email,
    role: input.role,
    phone: input.phone?.trim() || undefined,
    location: location || undefined,
    farmName: input.role === 'farmer' ? farmName : undefined,
  }
}

export async function signUpWithEmailPassword(
  input: SignupProfileInput,
  password: string,
): Promise<AuthUser> {
  if (password.length < 8) throw new Error('Password must be at least 8 characters.')
  const email = normalizeEmail(input.email)
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: input.name.trim(),
        role: input.role,
        phone: input.phone?.trim() || null,
        location: input.location?.trim() || null,
        farm_name: input.farmName?.trim() || null,
        bio: input.bio?.trim() || null,
      },
    },
  })
  if (error) throw new Error(error.message)
  if (!data.user) throw new Error('Supabase did not return a user after signup.')
  if (!data.session) {
    throw new Error('Email confirmation is still enabled in Supabase. Disable it in Auth → Sign In / Providers to use password-only signup.')
  }
  return saveProfile(data.user.id, input)
}

export async function signInWithEmailPassword(email: string, password: string): Promise<AuthUser> {
  const normalizedEmail = normalizeEmail(email)
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  })
  if (error || !data.user) {
    throw new Error(error?.message ?? 'Invalid email or password.')
  }

  const user = await getCurrentUser()
  if (!user) throw new Error('Your account profile could not be loaded.')
  return user
}

export async function completeMissingAccountProfile(input: SignupProfileInput): Promise<AuthUser> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw new Error(error.message)
  if (!data.user) throw new Error('Sign in again before completing your account profile.')
  return saveProfile(data.user.id, input)
}

export async function updatePassword(password: string): Promise<void> {
  if (password.length < 8) throw new Error('Password must be at least 8 characters.')
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw new Error(error.message)
  const { error: signOutError } = await supabase.auth.signOut()
  if (signOutError) throw new Error(signOutError.message)
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  const normalizedEmail = normalizeEmail(email)
  const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
    redirectTo: window.location.origin,
  })
  if (error) throw new Error(error.message)
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const { data, error: sessionError } = await supabase.auth.getSession()
  if (sessionError) throw new Error(sessionError.message)
  const authUser = data.session?.user
  if (!authUser) return null

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  let savedProfile = profile
  if (!savedProfile) {
    const metadata = authUser.user_metadata
    const role = metadata.role
    const fullName = typeof metadata.full_name === 'string' ? metadata.full_name : ''
    if ((role !== 'shopper' && role !== 'farmer') || !fullName.trim()) {
      throw new AccountProfileMissingError()
    }
    await saveProfile(authUser.id, {
      name: fullName,
      email: authUser.email ?? '',
      role,
      phone: typeof metadata.phone === 'string' ? metadata.phone : undefined,
      location: typeof metadata.location === 'string' ? metadata.location : undefined,
      farmName: typeof metadata.farm_name === 'string' ? metadata.farm_name : undefined,
      bio: typeof metadata.bio === 'string' ? metadata.bio : undefined,
    })
    const { data: repairedProfile, error: repairError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .single()
    if (repairError) throw new Error(repairError.message)
    savedProfile = repairedProfile
  }
  if (savedProfile.role !== 'shopper' && savedProfile.role !== 'farmer') {
    throw new Error('Your saved account has an invalid role.')
  }

  let farmName: string | undefined
  if (savedProfile.role === 'farmer') {
    const { data: farmer, error: farmerError } = await supabase
      .from('farmers')
      .select('farm_name')
      .eq('profile_id', authUser.id)
      .maybeSingle()
    if (farmerError) throw new Error(farmerError.message)
    farmName = farmer?.farm_name ?? undefined
  }

  return {
    id: savedProfile.id,
    name: savedProfile.full_name,
    email: savedProfile.email,
    role: savedProfile.role as UserRole,
    phone: savedProfile.phone ?? undefined,
    location: savedProfile.location ?? undefined,
    farmName,
  }
}

export async function logoutUser(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  if (error) throw new Error(error.message)
}
