import { useState, useEffect } from 'react';
import {
    crearRolCorporativo,
    desactivarRolCorporativo,
    listarRolesCorporativos,
    renombrarRolCorporativo,
    listarCorporativosParaRol,
    actualizarRelacionRolCorporativo,
} from '@/app/services/rolesTenantService';
import { toast } from 'react-toastify';
import { resolveEntityPublicId } from '@/app/utils/entityPublicId';

interface RolCorporativo {
    _id?: string;
    iud?: string;
    rol: string;
    tenantCorporativo?: string | { _id?: string; iud?: string } | null;
}

export function useRolesCorporativosModal(open: boolean) {
    const [roles, setRoles] = useState<RolCorporativo[]>([]);
    const [loading, setLoading] = useState(false);
    const [nuevoRol, setNuevoRol] = useState('');
    const [corporativos, setCorporativos] = useState<any[]>([]);
    const [corporativoId, setCorporativoId] = useState('');
    const [corporativoEditado, setCorporativoEditado] = useState('');
    const [creando, setCreando] = useState(false);
    // Edición (renombrar) y desactivación de un rol existente.
    const [editandoId, setEditandoId] = useState<string | null>(null);
    const [nombreEditado, setNombreEditado] = useState('');
    const [confirmarDesactivarId, setConfirmarDesactivarId] = useState<string | null>(null);
    const [procesandoId, setProcesandoId] = useState<string | null>(null);

    const cargarRoles = async () => {
        setLoading(true);
        try {
            const lista: RolCorporativo[] = await listarRolesCorporativos();
            setRoles(lista);
        } catch {
            toast.error('Error al cargar roles corporativos');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // Releer el alcance del servidor cada vez que se abre el formulario.
        if (open) {

            void cargarRoles();
            void listarCorporativosParaRol().then((lista) => {
                setCorporativos(lista);
                setCorporativoId(lista.length === 1 ? resolveEntityPublicId(lista[0]) : '');
            }).catch((e) => toast.error(e.message));
        } else {
            setNuevoRol('');
            setEditandoId(null);
            setConfirmarDesactivarId(null);
        }
    }, [open]);

    const handleCrear = async () => {
        const nombre = nuevoRol.trim().toUpperCase();
        if (!nombre) { toast.error('El nombre del rol es obligatorio'); return; }
        if (!corporativoId) { toast.error('Selecciona el corporativo del rol'); return; }
        setCreando(true);
        try {
            const body: Record<string, string> = { rol: nombre };
            if (corporativoId) body.tenantCorporativoId = corporativoId;

            await crearRolCorporativo(body);
            toast.success(`Rol corporativo "${nombre}" creado`);
            setNuevoRol('');
            await cargarRoles();
        } catch (err: any) {
            toast.error(String(err?.message || 'Error al crear rol corporativo'));
        } finally {
            setCreando(false);
        }
    };

    const handleGuardarEdicion = async (rol: RolCorporativo) => {
        const id = resolveEntityPublicId(rol);
        const nombre = nombreEditado.trim().toUpperCase();
        if (!id) return;
        if (!nombre) { toast.error('El nombre del rol es obligatorio'); return; }

        setProcesandoId(id);
        try {
            if (corporativoEditado) await actualizarRelacionRolCorporativo(id, nombre, corporativoEditado);
            else await renombrarRolCorporativo(id, nombre);
            toast.success(`Rol "${nombre}" actualizado`);
            setEditandoId(null);
            await cargarRoles();
        } catch (err: any) {
            toast.error(String(err?.message || 'Error al actualizar rol corporativo'));
        } finally {
            setProcesandoId(null);
        }
    };

    const handleDesactivar = async (rol: RolCorporativo) => {
        const id = resolveEntityPublicId(rol);
        if (!id) return;
        setProcesandoId(id);
        try {
            await desactivarRolCorporativo(id);
            toast.success(`Rol "${rol.rol}" desactivado`);
            setConfirmarDesactivarId(null);
            await cargarRoles();
        } catch (err: any) {
            toast.error(String(err?.message || 'Error al desactivar rol corporativo'));
        } finally {
            setProcesandoId(null);
        }
    };
    return { roles, loading, nuevoRol, setNuevoRol, corporativos, corporativoId, setCorporativoId, corporativoEditado, setCorporativoEditado, creando, editandoId, setEditandoId, nombreEditado, setNombreEditado, confirmarDesactivarId, setConfirmarDesactivarId, procesandoId, cargarRoles, handleCrear, handleGuardarEdicion, handleDesactivar };
}
