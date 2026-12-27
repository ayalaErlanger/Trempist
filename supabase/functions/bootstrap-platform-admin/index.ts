import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  const setupSecret = Deno.env.get('ADMIN_BOOTSTRAP_SECRET')
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!setupSecret || !supabaseUrl || !serviceRoleKey) {
    return json({ error: 'Bootstrap is not configured' }, 500)
  }

  let body: {
    setupSecret?: string
    name?: string
    email?: string
    password?: string
  }
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }

  if (body.setupSecret !== setupSecret) {
    return json({ error: 'Invalid setup secret' }, 401)
  }

  const name = body.name?.trim() ?? ''
  const email = body.email?.trim().toLowerCase() ?? ''
  const password = body.password ?? ''
  if (!name || !email || password.length < 6) {
    return json({ error: 'Name, email and password are required' }, 400)
  }

  const client = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data, error } = await client.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  })
  if (error || !data.user) {
    return json({ error: error?.message ?? 'Could not create user' }, 400)
  }

  const { error: claimError } = await client.rpc(
    'claim_platform_admin_bootstrap',
    { p_user_id: data.user.id },
  )
  if (claimError) {
    await client.auth.admin.deleteUser(data.user.id)
    return json({ error: claimError.message }, 400)
  }

  return json({ userId: data.user.id })
})
