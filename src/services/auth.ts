import { getSupabase } from '@/lib/supabase'

export interface Registration {
  name: string
  email: string
  phone: string
  city: string
  password: string
  inviteCode: string
}

export async function signIn(email: string, password: string) {
  const { error } = await getSupabase().auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) throw error
}

/** Resolves to true when the address must be confirmed before signing in. */
export async function signUp(input: Registration): Promise<boolean> {
  const { data, error } = await getSupabase().auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: `${window.location.origin}/communities`,
      // The database copies name, phone and city to the profile. The invite
      // code is used on first sign-in, once there is a session.
      data: {
        name: input.name.trim(),
        phone: input.phone.trim(),
        city: input.city.trim(),
        invite_code: input.inviteCode.trim(),
      },
    },
  })
  if (error) throw error
  // Supabase reports an already registered address as a user without identities.
  if (data.user?.identities?.length === 0)
    throw new Error('User already registered')
  return !data.session
}

export async function signOut() {
  const { error } = await getSupabase().auth.signOut({ scope: 'local' })
  if (error) throw error
}

export async function sendPasswordReset(email: string) {
  const { error } = await getSupabase().auth.resetPasswordForEmail(
    email.trim(),
    { redirectTo: `${window.location.origin}/reset-password` },
  )
  if (error) throw error
}

export async function changePassword(password: string) {
  const { error } = await getSupabase().auth.updateUser({ password })
  if (error) throw error
}

/** Sends the membership request for the code entered at registration. */
export async function redeemRegistrationInvite() {
  const { auth } = getSupabase()
  const { data } = await auth.getSession()
  const code: unknown = data.session?.user.user_metadata.invite_code
  if (typeof code !== 'string' || !code) return
  const { error } = await getSupabase().rpc('request_community_membership', {
    p_invitation_code: code,
  })
  // Keep the code for the next visit unless the database gave a final answer.
  if (error && error.code !== 'P0001') throw error
  await auth.updateUser({ data: { invite_code: null } })
  if (error && !error.message.includes('already exists')) throw error
}
