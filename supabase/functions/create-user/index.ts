import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { email, password, full_name, document_number, role_id, dependency_id } = await req.json()

    // Validar campos requeridos
    if (!email || !password || !full_name || !role_id || !dependency_id) {
      throw new Error('Faltan campos requeridos: email, password, full_name, role_id, dependency_id')
    }

    if (password.length < 6) {
      throw new Error('La contraseña debe tener al menos 6 caracteres')
    }

    // Crear cliente con service_role key (solo en servidor)
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Verificar que el usuario actual está autenticado
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('No autorizado')
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    )

    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      throw new Error('No autenticado')
    }

    // Verificar que el usuario actual es SUPERADMIN
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role_id')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      throw new Error('Error al verificar permisos')
    }

    if (profile.role_id !== 1) {
      throw new Error('Solo los superadmin pueden crear usuarios')
    }

    // Verificar que el rol y dependencia existen
    const { data: role } = await supabaseAdmin
      .from('roles')
      .select('id')
      .eq('id', role_id)
      .single()

    if (!role) {
      throw new Error('El rol especificado no existe')
    }

    const { data: dependency } = await supabaseAdmin
      .from('dependencies')
      .select('id')
      .eq('id', dependency_id)
      .single()

    if (!dependency) {
      throw new Error('La dependencia especificada no existe')
    }

    // Verificar si ya existe un usuario con ese email
    const { data: existingUser } = await supabaseAdmin.auth.admin.listUsers({
      filter: `email = '${email}'`
    })

    if (existingUser?.users && existingUser.users.length > 0) {
      throw new Error('Ya existe un usuario con ese email')
    }

    // Crear usuario en auth.users
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name, document_number }
    })

    if (authError) {
      throw new Error(`Error al crear usuario: ${authError.message}`)
    }

    // Esperar un momento para que el trigger cree el perfil
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Actualizar perfil con rol y dependencia
    const { data: profileData, error: updateError } = await supabaseAdmin
      .from('profiles')
      .update({ 
        role_id, 
        dependency_id,
        document_number: document_number || null
      })
      .eq('id', authData.user.id)
      .select(`
        *,
        roles(name, description),
        dependencies(name, color)
      `)
      .single()

    if (updateError) {
      throw new Error(`Error al actualizar perfil: ${updateError.message}`)
    }

    // Registrar auditoría
    await supabaseAdmin.from('audit_logs').insert({
      user_id: user.id,
      action: 'CREATE_USER',
      entity_type: 'user',
      entity_id: authData.user.id,
      new_data: {
        email,
        full_name,
        document_number,
        role_id,
        dependency_id
      }
    })

    return new Response(
      JSON.stringify({ 
        success: true, 
        user: profileData,
        message: 'Usuario creado exitosamente'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error.message 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400
      }
    )
  }
})
