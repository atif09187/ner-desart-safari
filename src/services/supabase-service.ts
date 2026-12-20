import { getSupabaseClient, isSupabaseClientConfigured } from '../lib/supabase';
import type {
  AdminActivityLog,
  AdminNotificationRecord,
  BookingRecord,
  PackageOverrideRecord,
  PaymentRecord,
  SupportConversationRecord,
  SupportInquiryRecord,
} from '../types/offers';
import type { ManagedGalleryAsset, SiteSettings, SupportMessage } from '../types/site';

export interface SupabaseAdminIdentity {
  uid: string;
  email: string;
  role: 'super_admin' | 'offer_admin' | 'analyst';
  idToken: string;
}

export interface SupabaseConnectionState {
  checkedAt: string | null;
  connected: boolean;
  configured: boolean;
  code: string | null;
  message: string | null;
}

let cachedConnectionState: SupabaseConnectionState = {
  checkedAt: null,
  connected: false,
  configured: isSupabaseClientConfigured(),
  code: null,
  message: null,
};

export function getSupabaseConnectionState(): SupabaseConnectionState {
  return cachedConnectionState;
}

export async function testSupabaseConnection(force = false): Promise<SupabaseConnectionState> {
  if (typeof window === 'undefined') {
    return cachedConnectionState;
  }
  if (!force && cachedConnectionState.checkedAt) {
    return cachedConnectionState;
  }

  const client = getSupabaseClient();
  if (!client) {
    cachedConnectionState = {
      checkedAt: new Date().toISOString(),
      connected: false,
      configured: false,
      code: 'not-configured',
      message: 'Supabase environment variables are not configured yet.',
    };
    return cachedConnectionState;
  }

  try {
    const { error } = await client.from('site_settings').select('id').limit(1);
    if (error) {
      cachedConnectionState = {
        checkedAt: new Date().toISOString(),
        connected: false,
        configured: true,
        code: error.code || 'query-error',
        message: 'Supabase reachable, but database query returned an error.',
      };
      return cachedConnectionState;
    }
    cachedConnectionState = {
      checkedAt: new Date().toISOString(),
      connected: true,
      configured: true,
      code: 'ok',
      message: 'Connected to Supabase PostgreSQL',
    };
  } catch {
    cachedConnectionState = {
      checkedAt: new Date().toISOString(),
      connected: false,
      configured: true,
      code: 'network-error',
      message: 'Unable to reach Supabase right now.',
    };
  }

  return cachedConnectionState;
}

async function resolveAdminIdentityFromSession(
  user: { id: string; email?: string | null; email_confirmed_at?: string | null },
  accessToken: string
): Promise<SupabaseAdminIdentity | null> {
  const client = getSupabaseClient();
  if (!client || !user.email_confirmed_at) return null;

  const { data: adminRow, error: roleErr } = await client
    .from('admin_users')
    .select('id, email, role, is_active')
    .eq('id', user.id)
    .maybeSingle();

  if (roleErr || !adminRow || adminRow.is_active !== true) {
    return null;
  }

  const role: SupabaseAdminIdentity['role'] =
    adminRow.role === 'offer_admin' || adminRow.role === 'analyst' || adminRow.role === 'super_admin'
      ? adminRow.role
      : 'super_admin';

  return {
    uid: user.id,
    email: String(user.email || adminRow.email || '').toLowerCase(),
    role,
    idToken: accessToken,
  };
}

export async function getCurrentSupabaseAdminSession(): Promise<SupabaseAdminIdentity | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error || !data.session?.user || !data.session.access_token) {
    return null;
  }
  return resolveAdminIdentityFromSession(data.session.user, data.session.access_token);
}

export function subscribeSupabaseAuthChanges(
  onIdentity: (identity: SupabaseAdminIdentity | null) => void
): () => void {
  const client = getSupabaseClient();
  if (!client) {
    return () => {};
  }
  const {
    data: { subscription },
  } = client.auth.onAuthStateChange((_event, session) => {
    if (!session?.user || !session.access_token) {
      onIdentity(null);
      return;
    }
    void resolveAdminIdentityFromSession(session.user, session.access_token)
      .then((identity) => onIdentity(identity))
      .catch(() => onIdentity(null));
  });
  return () => {
    subscription.unsubscribe();
  };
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

  const identity = await resolveAdminIdentityFromSession(data.user, data.session.access_token);
  if (!identity) {
    await client.auth.signOut().catch(() => {});
    throw new Error('Invalid email address or password.');
  }

  return identity;
}

export async function signOutSupabaseAdmin(): Promise<void> {
  const client = getSupabaseClient();
  if (client) {
    await client.auth.signOut();
  }
}

export function subscribePublicSiteSettings(
  onUpdate: (patch: Partial<SiteSettings>) => void
): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};
  const channel = client
    .channel('public:site_settings')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'site_settings', filter: 'id=eq.default' },
      (payload) => {
        const nextRow = payload.new as { data?: Partial<SiteSettings> } | undefined;
        if (nextRow?.data && typeof nextRow.data === 'object') {
          onUpdate(nextRow.data);
        }
      }
    )
    .subscribe();
  return () => {
    void client.removeChannel(channel);
  };
}

export function subscribePublicGallery(
  onUpdate: (items: ManagedGalleryAsset[]) => void
): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};
  const load = async () => {
    const { data, error } = await client
      .from('gallery')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true });
    if (error || !data) return;
    onUpdate(
      data.map((g) => ({
        id: String(g.id),
        src: String(g.src || ''),
        alt: String(g.alt || ''),
        caption: String(g.caption || ''),
        title: String(g.title || g.caption || ''),
        category: (String(g.category || 'landscapes') as ManagedGalleryAsset['category']),
        aspect: (String(g.aspect || 'landscape') as ManagedGalleryAsset['aspect']),
        fallbackGradient: String(
          g.fallback_gradient || 'linear-gradient(135deg, #24160E 0%, #A95022 50%, #F0B66B 100%)'
        ),
        sortOrder: Number(g.sort_order) || 100,
        isPublished: g.is_published !== false,
        createdAt: g.created_at ? String(g.created_at) : undefined,
        updatedAt: g.updated_at ? String(g.updated_at) : undefined,
      }))
    );
  };
  const channel = client
    .channel('public:gallery')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'gallery' }, () => {
      void load();
    })
    .subscribe();
  return () => {
    void client.removeChannel(channel);
  };
}

export function subscribePublicPackages(
  onUpdate: (overrides: PackageOverrideRecord[]) => void
): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};
  const load = async () => {
    const { data, error } = await client
      .from('packages')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error || !data) return;
    onUpdate(
      data.map((p) => ({
        id: String(p.id),
        adultPrice: Number(p.adult_price) || 100,
        sellingPrice:
          p.selling_price !== null && p.selling_price !== undefined
            ? Number(p.selling_price)
            : null,
        privateVehiclePrice:
          p.private_vehicle_price !== null && p.private_vehicle_price !== undefined
            ? Number(p.private_vehicle_price)
            : null,
        availability: (p.availability as PackageOverrideRecord['availability']) || 'Daily',
        featured: Boolean(p.featured),
        isPublished: p.is_published !== false,
        sortOrder: Number(p.sort_order) || 100,
        updatedAt: p.updated_at ? String(p.updated_at) : undefined,
      }))
    );
  };
  const channel = client
    .channel('public:packages')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'packages' }, () => {
      void load();
    })
    .subscribe();
  return () => {
    void client.removeChannel(channel);
  };
}

export function subscribeAdminSupportMessages(
  conversationId: string,
  onMessages: (messages: SupportMessage[]) => void
): () => void {
  const client = getSupabaseClient();
  if (!client || !conversationId) return () => {};

  const load = async () => {
    const { data, error } = await client
      .from('support_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });
    if (error || !data) return;
    onMessages(
      data.map((m) => ({
        id: String(m.id),
        conversationId: String(m.conversation_id),
        sender: m.sender === 'agent' ? 'agent' : 'customer',
        text: String(m.text || ''),
        timestamp: String(m.created_at || new Date().toISOString()),
        status: (m.status as SupportMessage['status']) || 'delivered',
        deliveredAt: m.delivered_at ? String(m.delivered_at) : undefined,
        seenAt: m.seen_at ? String(m.seen_at) : undefined,
        isAutoAck: Boolean(m.is_auto_ack),
      }))
    );
  };

  void load();
  const channel = client
    .channel(`admin:support_messages:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'support_messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      () => {
        void load();
      }
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}

export function subscribeAdminSupabaseEvents(onChange: () => void): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};

  const channel = client
    .channel('admin:workspace_sync')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'support_conversations' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'support_messages' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, onChange)
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}

export type {
  AdminActivityLog,
  AdminNotificationRecord,
  BookingRecord,
  PaymentRecord,
  SupportConversationRecord,
  SupportInquiryRecord,
};
