import { getSupabaseClient } from '../lib/supabase';

export interface SupabaseAdminIdentity {
  uid: string;
  email: string;
  role: 'super_admin' | 'offer_admin' | 'analyst';
  idToken: string;
}

export async function signInAdminWithSupabase(
  email: string,
  password: string
): Promise<SupabaseAdminIdentity> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Authentication service is not configured yet.');
  }

  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error || !data.session || !data.user) {
    throw new Error('Invalid email address or password.');
  }

  if (!data.user.email_confirmed_at) {
    await client.auth.signOut().catch(() => {});
    throw new Error(
      'Please verify your email address first. Check your inbox (and Spam/Junk), confirm your email, then sign in again.'
    );
  }

  const { data: adminRow, error: roleErr } = await client
    .from('admin_users')
    .select('id, email, role, is_active')
    .eq('id', data.user.id)
    .maybeSingle();

  if (roleErr || !adminRow || adminRow.is_active !== true) {
    await client.auth.signOut().catch(() => {});
    throw new Error('Invalid email address or password.');
  }

  const role =
    adminRow.role === 'offer_admin' || adminRow.role === 'analyst' || adminRow.role === 'super_admin'
      ? adminRow.role
      : 'super_admin';

  return {
    uid: data.user.id,
    email: String(data.user.email || email).toLowerCase(),
    role,
    idToken: data.session.access_token,
  };
}

export async function signOutSupabaseAdmin(): Promise<void> {
  const client = getSupabaseClient();
  if (client) {
    await client.auth.signOut();
  }
}
