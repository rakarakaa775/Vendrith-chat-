import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const CONFIRMATION = 'DELETE MY VENDRITH ACCOUNT'
const ATTACHMENT_BUCKET = 'vendrith-chat-attachments'
const MAX_AUTH_AGE_SECONDS = 10 * 60

type StorageObject = { bucket_id: string; name: string }

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function authTimeFromJwt(token: string): number | null {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const decoded = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')))
    return typeof decoded.auth_time === 'number' ? decoded.auth_time : null
  } catch {
    return null
  }
}

async function removeStorageObjects(admin: SupabaseClient, objects: StorageObject[]) {
  const grouped = new Map<string, Set<string>>()
  for (const object of objects) {
    if (!object.bucket_id || !object.name) continue
    const paths = grouped.get(object.bucket_id) ?? new Set<string>()
    paths.add(object.name)
    grouped.set(object.bucket_id, paths)
  }

  for (const [bucket, pathSet] of grouped) {
    const paths = [...pathSet]
    for (let offset = 0; offset < paths.length; offset += 1000) {
      const { error } = await admin.storage.from(bucket).remove(paths.slice(offset, offset + 1000))
      if (error) throw new Error(`storage_remove_failed:${bucket}`)
    }
  }
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' })

  const authorization = request.headers.get('Authorization') ?? ''
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
  if (!token) return json(401, { error: 'authentication_required' })

  let body: { confirmation?: string }
  try {
    body = await request.json()
  } catch {
    return json(400, { error: 'invalid_request_body' })
  }
  if (body.confirmation !== CONFIRMATION) return json(400, { error: 'explicit_confirmation_required' })

  const authTime = authTimeFromJwt(token)
  const nowSeconds = Math.floor(Date.now() / 1000)
  if (!authTime || authTime > nowSeconds + 60 || nowSeconds - authTime > MAX_AUTH_AGE_SECONDS) {
    return json(401, { error: 'recent_sign_in_required' })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !anonKey || !serviceKey) return json(503, { error: 'deletion_service_not_configured' })

  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: authData, error: authError } = await userClient.auth.getUser(token)
  const user = authData.user
  if (authError || !user || user.is_anonymous) return json(401, { error: 'valid_account_session_required' })

  const userId = user.id

  // This Supabase project also hosts World of Vendrith. Never delete a shared
  // Auth identity while it still owns any non-Chat records.
  const crossAppReferences: Array<[string, string]> = [
    ['ai_improvement_evaluations', 'owner_id'],
    ['ai_improvement_proposals', 'owner_id'],
    ['asset_license_registry', 'created_by'],
    ['asset_registry', 'created_by'],
    ['asset_sources', 'created_by'],
    ['audit_logs', 'user_id'],
    ['buildings', 'owner_id'],
    ['containers', 'owner_id'],
    ['devices', 'user_id'],
    ['editor_map_identity', 'created_by'],
    ['editor_map_interior', 'created_by'],
    ['editor_map_versions', 'created_by'],
    ['map_editor_clipboards', 'user_id'],
    ['map_editor_command_groups', 'user_id'],
    ['map_editor_gizmo_sessions', 'user_id'],
    ['map_editor_runtime_snapshots', 'created_by'],
    ['map_editor_save_slots', 'created_by'],
    ['map_editor_selections', 'user_id'],
    ['map_versions', 'created_by'],
    ['maps', 'created_by'],
    ['notifications', 'user_id'],
    ['npc_creator_runtime_contract_overrides', 'created_by'],
    ['profiles', 'user_id'],
    ['sessions', 'user_id'],
    ['settings', 'user_id'],
    ['user_lives', 'user_id'],
    ['user_roles', 'user_id'],
    ['vandrith_map_editor_clipboard', 'user_id'],
    ['vandrith_map_editor_command_groups', 'user_id'],
    ['vandrith_map_editor_duplicate_groups', 'user_id'],
    ['vandrith_map_editor_gizmo_sessions', 'user_id'],
    ['vandrith_map_editor_selection', 'user_id'],
    ['vandrith_map_editor_transform_groups', 'user_id'],
    ['vendrith_ai_sessions', 'user_id'],
    ['vendrith_ai_messages', 'user_id'],
    ['vendrith_creator_action_proposals', 'user_id'],
    ['vendrith_runtime_intents', 'user_id'],
    ['world_runtime_leases', 'user_id'],
    ['world_runtime_mutation_log', 'user_id'],
    ['world_runtime_checkpoints', 'user_id'],
    ['vendrith_runtime_intent_reconciliation_audit', 'user_id'],
    ['vendrith_development_action_proposals', 'user_id'],
    ['vendrith_development_action_audit', 'user_id'],
    ['vendrith_development_execution_audit', 'user_id'],
  ]
  const crossAppResults = await Promise.all(crossAppReferences.map(async ([table, column]) => {
    const { data, error } = await admin.from(table).select(column).eq(column, userId).limit(1)
    if (error) throw new Error(`cross_app_data_check_failed:${table}`)
    return data?.length ? table : null
  }))
  const protectedWorldData = crossAppResults.filter(Boolean)
  if (protectedWorldData.length) {
    await admin.from('chat_account_deletion_jobs').upsert({
      user_id: userId,
      status: 'blocked',
      last_error: 'shared_auth_identity_has_world_data',
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' })
    return json(409, { error: 'shared_auth_identity_has_world_data', protected_areas: protectedWorldData.length })
  }

  const { data: ownedGroups, error: groupError } = await admin
    .from('chat_members')
    .select('conversation_id, chat_conversations!inner(kind, title)')
    .eq('user_id', userId)
    .eq('role', 'owner')
    .eq('chat_conversations.kind', 'group')
  if (groupError) return json(503, { error: 'group_ownership_check_failed' })
  if ((ownedGroups ?? []).length > 0) {
    await admin.from('chat_account_deletion_jobs').upsert({
      user_id: userId,
      status: 'blocked',
      last_error: 'group_ownership_transfer_required',
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' })
    return json(409, { error: 'transfer_group_ownership_before_deletion', blocked_groups: ownedGroups.length })
  }

  // Revoke refresh-token sessions before changing account data. The current
  // access JWT may remain valid until exp, so membership cleanup below is also
  // mandatory and the app must never rely on token revocation alone.
  const logoutResponse = await fetch(`${supabaseUrl}/auth/v1/logout`, {
    method: 'POST',
    headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
  })
  if (!logoutResponse.ok) return json(503, { error: 'session_revocation_failed' })

  const timestamp = new Date().toISOString()
  const tombstoneUsername = `deleted_${userId.replaceAll('-', '').slice(0, 12)}`
  const { data: priorJob } = await admin.from('chat_account_deletion_jobs')
    .select('attempts,status').eq('user_id', userId).maybeSingle()
  if (priorJob?.status === 'completed') return json(200, { status: 'completed' })
  const { error: jobError } = await admin.from('chat_account_deletion_jobs').upsert({
    user_id: userId,
    status: 'processing',
    attempts: (priorJob?.attempts ?? 0) + 1,
    updated_at: timestamp,
    last_error: null,
  }, { onConflict: 'user_id' })
  if (jobError) return json(503, { error: 'deletion_job_unavailable' })

  try {
    const { error: profileError } = await admin.from('chat_profiles').upsert({
      user_id: userId,
      username: tombstoneUsername,
      display_name: 'Deleted account',
      discoverable: false,
      show_online_status: false,
      show_last_seen: false,
      deleted_at: timestamp,
      updated_at: timestamp,
    }, { onConflict: 'user_id' })
    if (profileError) throw new Error('profile_tombstone_failed')

    const { data: attachmentRows, error: attachmentError } = await admin
      .from('chat_attachments').select('object_path').eq('uploader_id', userId)
    if (attachmentError) throw new Error('attachment_inventory_failed')

    // The Non-Production project has one private bucket, and every upload is
    // registered in chat_attachments before Storage accepts the object.
    const objects: StorageObject[] = (attachmentRows ?? []).map((row: { object_path: string }) => ({
      bucket_id: ATTACHMENT_BUCKET,
      name: row.object_path,
    }))
    await removeStorageObjects(admin, objects)

    const cleanupOperations = await Promise.all([
      admin.from('chat_attachments').delete().eq('uploader_id', userId),
      admin.from('chat_notifications').delete().or(`user_id.eq.${userId},actor_id.eq.${userId}`),
      admin.from('chat_notification_preferences').delete().eq('user_id', userId),
      admin.from('chat_friend_requests').delete().or(`sender_id.eq.${userId},recipient_id.eq.${userId}`),
      admin.from('chat_friendships').delete().or(`user_low.eq.${userId},user_high.eq.${userId}`),
      admin.from('chat_blocks').delete().or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`),
      admin.from('chat_presence').delete().eq('user_id', userId),
      admin.from('chat_message_reactions').delete().eq('user_id', userId),
      admin.from('chat_message_pins').delete().eq('pinned_by', userId),
      admin.from('chat_members').delete().eq('user_id', userId),
    ])
    if (cleanupOperations.some((result) => result.error)) throw new Error('account_data_cleanup_failed')

    const { error: deleteAuthError } = await admin.auth.admin.deleteUser(userId)
    if (deleteAuthError) throw new Error('auth_user_deletion_failed')

    const { error: completeError } = await admin.from('chat_account_deletion_jobs').update({
      status: 'completed',
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      last_error: null,
    }).eq('user_id', userId)
    if (completeError) return json(202, { status: 'auth_deleted_receipt_pending' })

    return json(200, { status: 'completed' })
  } catch (error) {
    const code = error instanceof Error ? error.message : 'deletion_failed'
    await admin.from('chat_account_deletion_jobs').update({
      status: 'failed',
      last_error: code.slice(0, 120),
      updated_at: new Date().toISOString(),
    }).eq('user_id', userId)
    return json(500, { error: code, retryable: true })
  }
})
