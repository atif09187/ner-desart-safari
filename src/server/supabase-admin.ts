import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedSupabaseAdmin: SupabaseClient | null = null;
let cachedConfigKey = '';

export function hasSupabaseServerCredentials(): boolean {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return Boolean(url && serviceKey);
}

export function getSupabaseUrl(): string {
  return (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
}

export function getSupabaseAdminClient(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey) {
    return null;
  }
  const key = `${url}::${serviceKey.slice(0, 12)}`;
  if (cachedSupabaseAdmin && cachedConfigKey === key) {
    return cachedSupabaseAdmin;
  }
  cachedSupabaseAdmin = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  cachedConfigKey = key;
  return cachedSupabaseAdmin;
}

export interface VerifiedSupabaseAdmin {
  uid: string;
  email: string;
  role: 'super_admin' | 'offer_admin' | 'analyst';
  emailVerified: boolean;
}

const VALID_ROLES = new Set<VerifiedSupabaseAdmin['role']>([
  'super_admin',
  'offer_admin',
  'analyst',
]);

export async function verifySupabaseAdminToken(
  accessToken: string
): Promise<VerifiedSupabaseAdmin | null> {
  const client = getSupabaseAdminClient();
  if (!client || !accessToken || accessToken.split('.').length !== 3) {
    return null;
  }
  try {
    const { data: userData, error: authErr } = await client.auth.getUser(accessToken);
    if (authErr || !userData?.user) {
      return null;
    }
    const user = userData.user;
    if (!user.email || !user.email_confirmed_at) {
      return null;
    }

    const { data: adminRow, error: roleErr } = await client
      .from('admin_users')
      .select('id, email, role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    if (roleErr || !adminRow || adminRow.is_active !== true) {
      return null;
    }
    const role = String(adminRow.role || '').trim() as VerifiedSupabaseAdmin['role'];
    if (!VALID_ROLES.has(role)) {
      return null;
    }

    return {
      uid: user.id,
      email: String(user.email).toLowerCase(),
      role,
      emailVerified: true,
    };
  } catch {
    return null;
  }
}
