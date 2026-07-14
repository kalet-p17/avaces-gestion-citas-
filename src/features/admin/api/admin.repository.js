import { supabase } from '../../../lib/supabase';

export class AdminRepository {

    //USUARIOS: listar con filtros y paginación
    static async getUsers({ role, status, search, page = 1, limit = 20 } = {}) {
        let query = supabase
        .from('profiles')
        .select(
            `
            *,
            roles(name, description),
            dependencies(name)
            `, { count: 'exact' });

        if (role) query = query.eq('roles.name', role);
        if (status !== undefined) query = query.eq('is_active', status);
        if (search) {
            query = query.or(`full_name.ilike.%${search}%, document_number.ilike.%${search}%`);
        }

        const from = (page - 1) * limit;
        const to = from + limit - 1;

        const { data, error, count } = await query.range(from, to);

        if (error) throw new Error(`Error fetching users: ${error.message}`);
        return { users: data, total: count, page, totalPages: Math.ceil(count / limit) };
    }

    //USUARIOS: Actualizar rol, dependencia o estado
    static async updateUser(userId, updates, adminId) {
        //1. obtener datos actuales para auditoria
        const { data: oldData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

        //2. Aplicar cambios
        const { data: newData, error } = await supabase
        .from('profiles')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', userId)
        .single();

        if (error) throw error;

        //3. Registrar auditoria
        await this.logAudit({
            userId: adminId,
            action: 'UPDATE_USER',
            entityType: 'user',
            entityId: userId,
            oldData,
            newData,
        });

        return newData;
    }

    //USUARIOS: Crear nuevo usuario via Edge Function
    static async createUser({ email, password, full_name, document_number, roleId, dependencyId }) {
        const { data, error } = await supabase.functions.invoke('create-user', {
            body: {
                email,
                password,
                full_name,
                document_number,
                role_id: roleId,
                dependency_id: dependencyId
            }
        });

        if (error) {
            throw new Error(error.message || 'Error al crear usuario');
        }

        if (!data.success) {
            throw new Error(data.error || 'Error al crear usuario');
        }

        return data.user;
    }

    //AUDITORIA: obtener logs con filtros
    static async getAuditLogs({ action, userId, dateFrom, dateTo, page = 1, limit = 50 } = {}) {
        let query = supabase
        .from('audit_logs')
        .select(`
            *,
            admin:profiles!user_id (full_name)
            `, { count: 'exact' });

        if (action) query = query.eq('action', action);
        if (userId) query = query.eq('entity_id', userId);
        if (dateFrom) query = query.gte('created_at', dateFrom);
        if (dateTo) query = query.lte('created_at', dateTo);

        const from = (page - 1) * limit;
        const { data, error, count } = await query
        .order('created_at', { ascending: false })
        .range(from, from + limit - 1);

        if (error) throw error;
        return { logs: data, total: count };
    }

    // CONFIGURACION: Obtener y actualizar
    static async getConfig() {
        const { data, error } = await supabase
        .from('system_config')
        .select('*');

        if (error) throw error;
        return data.reduce((acc, item) => ({ ...acc, [item.key]: item.value }), {});
    }

    static async updateConfig(key, value, adminId) {
        const { data: oldConfig } = await supabase
        .from('system_config')
        .select('*')
        .eq('key', key)
        .single();

        const { data, error } = await supabase
        .from('system_config')
        .update({
            value,
            updated_by: adminId,
            updated_at: new Date().toISOString()
        })
        .eq('key', key)
        .select()
        .single();

        if (error) throw error;

        await this.logAudit({
            userId: adminId,
            action: 'UPDATE_CONFIG',
            entityType: 'config',
            entityId: key,
            oldData: oldConfig,
            newData: data
        });
        return data;
    }

    // Helper: Registrar accion en auditoria
    static async logAudit({ userId, action, entityType, entityId, oldData, newData }) {
        const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : null;

        await supabase.from('audit_logs').insert({
            user_id: userId,
            action,
            entity_type: entityType,
            entity_id: entityId,
            old_data: oldData,
            new_data: newData,
            user_agent: userAgent
        });
    }
}
