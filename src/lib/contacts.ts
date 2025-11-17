import { supabase } from '../config/supabase';

export interface Contact {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone?: string;
  relationship?: string;
  notes?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateContactData {
  full_name: string;
  email: string;
  phone?: string;
  relationship?: string;
  notes?: string;
}

export interface UpdateContactData extends Partial<CreateContactData> {
  is_active?: boolean;
}

/**
 * Get all contacts for the current user
 */
export async function getContacts(userId: string): Promise<Contact[]> {
  try {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching contacts:', error);
    throw error;
  }
}

/**
 * Get active contacts only
 */
export async function getActiveContacts(userId: string): Promise<Contact[]> {
  try {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('full_name', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching active contacts:', error);
    throw error;
  }
}

/**
 * Get a single contact by ID
 */
export async function getContact(contactId: string): Promise<Contact | null> {
  try {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('id', contactId)
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching contact:', error);
    return null;
  }
}

/**
 * Check if user can add more contacts based on their plan
 */
export async function checkContactLimit(userId: string): Promise<{ canAdd: boolean; current: number; max: number }> {
  try {
    const { data, error } = await supabase.rpc('check_contact_limit', {
      p_user_id: userId
    });

    if (error) throw error;

    // Get current count
    const { data: countData, error: countError } = await supabase.rpc('get_contact_count', {
      p_user_id: userId
    });

    if (countError) throw countError;

    // Get user's plan to determine max
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('plan_type')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    const planType = subscription?.plan_type || 'free';
    const maxContacts = planType === 'unlimited' ? 200 : planType === 'lite' ? 20 : 10;

    return {
      canAdd: data === true,
      current: countData || 0,
      max: maxContacts
    };
  } catch (error) {
    console.error('Error checking contact limit:', error);
    return { canAdd: true, current: 0, max: 10 }; // Default to free tier
  }
}

/**
 * Create a new contact
 */
export async function createContact(userId: string, contactData: CreateContactData): Promise<Contact> {
  try {
    // Check contact limit first
    const limitCheck = await checkContactLimit(userId);
    if (!limitCheck.canAdd) {
      throw new Error(`You have reached your contact limit (${limitCheck.max}). Please upgrade your plan to add more contacts.`);
    }

    const { data, error } = await supabase
      .from('contacts')
      .insert({
        user_id: userId,
        ...contactData,
        is_active: true
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error creating contact:', error);
    throw error;
  }
}

/**
 * Update an existing contact
 */
export async function updateContact(contactId: string, updates: UpdateContactData): Promise<Contact> {
  try {
    const { data, error } = await supabase
      .from('contacts')
      .update(updates)
      .eq('id', contactId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error updating contact:', error);
    throw error;
  }
}

/**
 * Delete a contact (soft delete by setting is_active to false)
 */
export async function deactivateContact(contactId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('contacts')
      .update({ is_active: false })
      .eq('id', contactId);

    if (error) throw error;
  } catch (error) {
    console.error('Error deactivating contact:', error);
    throw error;
  }
}

/**
 * Permanently delete a contact
 */
export async function deleteContact(contactId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('contacts')
      .delete()
      .eq('id', contactId);

    if (error) throw error;
  } catch (error) {
    console.error('Error deleting contact:', error);
    throw error;
  }
}

/**
 * Reactivate a contact
 */
export async function reactivateContact(contactId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('contacts')
      .update({ is_active: true })
      .eq('id', contactId);

    if (error) throw error;
  } catch (error) {
    console.error('Error reactivating contact:', error);
    throw error;
  }
}

/**
 * Get contact statistics
 */
export async function getContactStats(userId: string) {
  try {
    const { data: contacts, error } = await supabase
      .from('contacts')
      .select('is_active')
      .eq('user_id', userId);

    if (error) throw error;

    const total = contacts?.length || 0;
    const active = contacts?.filter(c => c.is_active).length || 0;
    const inactive = total - active;

    return { total, active, inactive };
  } catch (error) {
    console.error('Error fetching contact stats:', error);
    return { total: 0, active: 0, inactive: 0 };
  }
}
