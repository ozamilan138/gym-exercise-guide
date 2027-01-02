import { getSupabase } from '@/lib/supabase';

export type FeedbackCategory = 'suggestion' | 'issue';
export type FeedbackStatus = 'open' | 'done';

export interface FeedbackItem {
  id: string;
  user_id: string | null;
  user_email: string | null;
  category: FeedbackCategory;
  message: string;
  page_view: string | null;
  status: FeedbackStatus;
  created_at: string;
}

export async function checkIsAdmin(userId: string | null): Promise<boolean> {
  if (!userId) return false;
  const supabase = getSupabase();
  if (!supabase) return false;
  const { data, error } = await supabase
    .from('app_admins')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) return false;
  return true;
}

export async function submitFeedback(input: {
  userId: string | null;
  userEmail: string | null;
  category: FeedbackCategory;
  message: string;
  pageView: string;
}): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'Database is not connected.' };

  const cleanMsg = input.message.trim();
  if (cleanMsg.length < 3) {
    return { ok: false, error: 'Please write at least 3 characters.' };
  }

  const cleanEmail = input.userEmail?.trim().slice(0, 254) || null;
  const { error } = await supabase.from('feedback').insert({
    user_id: input.userId,
    user_email: cleanEmail,
    category: input.category,
    message: cleanMsg.slice(0, 1500),
    page_view: input.pageView.slice(0, 32),
    status: 'open',
  });

  if (error) {
    return { ok: false, error: 'Could not send feedback. Please try again.' };
  }
  return { ok: true };
}

export async function fetchAllFeedback(): Promise<{ items: FeedbackItem[]; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { items: [], error: 'Database is not connected.' };

  const { data, error } = await supabase
    .from('feedback')
    .select('id, user_id, user_email, category, message, page_view, status, created_at')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    return { items: [], error: 'Could not load feedback.' };
  }
  return { items: (data ?? []) as FeedbackItem[] };
}

export async function updateFeedbackStatus(
  id: string,
  status: FeedbackStatus
): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;
  const { error } = await supabase.from('feedback').update({ status }).eq('id', id);
  return !error;
}

export async function deleteFeedbackItem(id: string): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;
  const { error } = await supabase.from('feedback').delete().eq('id', id);
  return !error;
}
