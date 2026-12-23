import { supabase } from './supabase';

export type PageRecord = {
  id: string;
  slug: string;
  title: string;
  content: Record<string, unknown>;
  status: 'draft' | 'published';
  updated_at: string;
};
export type PageVersion = {
  id: number;
  page_id: string;
  snapshot: Record<string, unknown>;
  created_at: string;
};
function client() {
  if (!supabase) throw new Error('Supabase não configurado.');
  return supabase;
}
async function requireAdmin() {
  const db = client();
  const { data: userData, error: authError } = await db.auth.getUser();
  if (authError || !userData.user) throw new Error('É necessário iniciar sessão.');
  const { data, error } = await db.rpc('lm_nova_is_admin');
  if (error || data !== true) throw new Error('Permissões administrativas insuficientes.');
  return db;
}
export async function listPublicPages(): Promise<PageRecord[]> {
  const { data, error } = await client().from('lm_nova_pages')
    .select('id,slug,title,content,status,updated_at')
    .eq('status', 'published').order('title');
  if (error) throw error;
  return (data ?? []) as PageRecord[];
}
export async function listAdminPages(): Promise<PageRecord[]> {
  const db = await requireAdmin();
  const { data, error } = await db.from('lm_nova_pages')
    .select('id,slug,title,content,status,updated_at').order('updated_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as PageRecord[];
}
export async function createDraft(slug: string, title: string): Promise<PageRecord> {
  const db = await requireAdmin();
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('Identificador inválido.');
  const { data, error } = await db.from('lm_nova_pages')
    .insert({ slug, title, content: {}, status: 'draft' })
    .select('id,slug,title,content,status,updated_at').single();
  if (error) throw error;
  return data as PageRecord;
}
export async function saveDraft(id: string, title: string, content: Record<string, unknown>) {
  const db = await requireAdmin();
  const { error } = await db.from('lm_nova_pages')
    .update({ title, content, status: 'draft' }).eq('id', id);
  if (error) throw error;
}
export async function publishPage(id: string) {
  const db = await requireAdmin();
  const { error } = await db.from('lm_nova_pages')
    .update({ status: 'published' }).eq('id', id);
  if (error) throw error;
}
export async function getPageVersions(pageId: string): Promise<PageVersion[]> {
  const db = await requireAdmin();
  const { data, error } = await db.from('lm_nova_page_versions')
    .select('id,page_id,snapshot,created_at').eq('page_id', pageId)
    .order('created_at', { ascending: false }).limit(30);
  if (error) throw error;
  return (data ?? []) as PageVersion[];
}
