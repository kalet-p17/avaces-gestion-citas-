import { useState, useCallback } from "react";
import { AdminRepository } from "../../features/admin/api/admin.repository";
import { useAuth } from "../../providers/useAuth";
import { toast } from "sonner";

export function useAdmin() {
    const { user } = useAuth();
    const [users, setUsers] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);
    const [config, setConfig] = useState(null);
    const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
    const [loading, setLoading] = useState(false);

    const fetchUsers = useCallback(async (filters = {}) => {
        setLoading(true);
        try {
            const result = await AdminRepository.getUsers(filters);
            setUsers(result.users);
            setPagination({ 
                page: result.page, 
                totalPages: result.totalPages, 
                total: result.total 
            });
        } catch {
            toast.error("Error al cargando los usuarios ");
        } finally {
            setLoading(false);
        }
    }, []);

    const updateUserRole = async (userId, {roleId, dependencyId, isActive}) => {
        try {
            await AdminRepository.updateUser(userId, { role_id: roleId, 
            dependency_id: dependencyId, 
            is_active: isActive 
        }, user.id);

            toast.success("Usuario actualizado exitosamente");
            await fetchUsers();
        } catch (err) {
            toast.error(err.message);
        }
    }

    const createUser = async (userData) => {
        try {
            await AdminRepository.createUser(userData);
            toast.success("Usuario creado exitosamente");
            await fetchUsers();
        } catch (err) {
            toast.error(err.message); 
        }
    }

    //Auditoria
    const fetchAuditLogs = useCallback(async (filters = {}) => {
        setLoading(true);
        try {
            const result = await AdminRepository.getAuditLogs(filters);
            setAuditLogs(result.logs);
        } catch (error) {
            toast.error(error.message || 'Error cargando auditoría');
        } finally {
            setLoading(false);
        }
    
    }, []);

    //Configuraci'on
    const fetchConfig = useCallback(async () => {
        try {
            const data = await AdminRepository.getConfig();
            setConfig(data);
        } catch {
            toast.error('Error cargando configuracióm');
        }    
    }, []);

    const updateConfig =  async (key, value ) => {
        try {
            await AdminRepository.updateConfig(key, value, user.id);
            toast.success('Configuración actualizada');
            await fetchConfig();
        } catch (err) {
            toast.error(err.message);
        }
    };

    return{
        users,
        auditLogs,
        config,
        pagination,
        loading,
        fetchUsers,
        updateUserRole,
        createUser,
        fetchAuditLogs,
        fetchConfig,
        updateConfig
    };
}