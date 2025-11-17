import { supabase } from '../config/supabase';

export type AdminRole = 'super_admin' | 'admin' | 'moderator' | 'support';

export interface AdminUser {
  id: string;
  user_id: string;
  role: AdminRole;
  is_active: boolean;
  permissions: Record<string, boolean>;
  created_at: string;
  updated_at: string;
  last_login_at?: string;
}

export interface DashboardStats {
  total_users: number;
  active_users: number;
  total_secrets: number;
  active_secrets: number;
  total_contacts: number;
  total_notifications: number;
  pending_notifications: number;
  total_payments: number;
  active_subscriptions: number;
  premium_users: number;
}

/**
 * Check if current user is an admin
 */
export async function isAdmin(): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('is_admin');

    if (error) {
      console.error('Error checking admin status:', error);
      return false;
    }

    return data === true;
  } catch (error) {
    console.error('Error checking admin status:', error);
    return false;
  }
}

/**
 * Get admin role for current user
 */
export async function getAdminRole(): Promise<AdminRole | null> {
  try {
    const { data, error } = await supabase.rpc('get_admin_role');

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error getting admin role:', error);
    return null;
  }
}

/**
 * Get dashboard statistics
 */
export async function getDashboardStats(): Promise<DashboardStats | null> {
  try {
    const { data, error } = await supabase.rpc('get_admin_dashboard_stats');

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return null;
  }
}

/**
 * Search users
 */
export async function searchUsers(
  searchTerm: string = '',
  limit: number = 50,
  offset: number = 0
) {
  try {
    const { data, error } = await supabase.rpc('search_users', {
      p_search_term: searchTerm,
      p_limit: limit,
      p_offset: offset
    });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error searching users:', error);
    return [];
  }
}

/**
 * Get detailed user information
 */
export async function getUserDetails(userId: string) {
  try {
    const { data, error } = await supabase.rpc('get_user_admin_details', {
      p_user_id: userId
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching user details:', error);
    return null;
  }
}

/**
 * Log an admin action
 */
export async function logAdminAction(
  action: string,
  entityType: string,
  entityId?: string,
  oldValues?: Record<string, any>,
  newValues?: Record<string, any>
) {
  try {
    const { data, error } = await supabase.rpc('log_admin_action', {
      p_action: action,
      p_entity_type: entityType,
      p_entity_id: entityId || null,
      p_old_values: oldValues || null,
      p_new_values: newValues || null
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error logging admin action:', error);
    return null;
  }
}

/**
 * Get audit logs
 */
export async function getAuditLogs(limit: number = 100) {
  try {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    return [];
  }
}

/**
 * Get all admin users
 */
export async function getAdminUsers(): Promise<AdminUser[]> {
  try {
    const { data, error } = await supabase
      .from('admin_users')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching admin users:', error);
    return [];
  }
}

/**
 * Update admin user
 */
export async function updateAdminUser(
  adminUserId: string,
  updates: Partial<AdminUser>
) {
  try {
    const { data, error } = await supabase
      .from('admin_users')
      .update(updates)
      .eq('id', adminUserId)
      .select()
      .single();

    if (error) throw error;

    // Log the action
    await logAdminAction('update_admin_user', 'admin_users', adminUserId, {}, updates);

    return data;
  } catch (error) {
    console.error('Error updating admin user:', error);
    throw error;
  }
}

/**
 * Create admin user
 */
export async function createAdminUser(
  userId: string,
  role: AdminRole
): Promise<AdminUser | null> {
  try {
    const { data, error } = await supabase
      .from('admin_users')
      .insert({
        user_id: userId,
        role,
        is_active: true
      })
      .select()
      .single();

    if (error) throw error;

    // Log the action
    await logAdminAction('create_admin_user', 'admin_users', data.id, {}, { userId, role });

    return data;
  } catch (error) {
    console.error('Error creating admin user:', error);
    return null;
  }
}

/**
 * Deactivate admin user
 */
export async function deactivateAdminUser(adminUserId: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('admin_users')
      .update({ is_active: false })
      .eq('id', adminUserId);

    if (error) throw error;

    // Log the action
    await logAdminAction('deactivate_admin_user', 'admin_users', adminUserId);

    return true;
  } catch (error) {
    console.error('Error deactivating admin user:', error);
    return false;
  }
}
