import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { esRolDiosExacto } from '@/app/utils/esDios';
import { resolveEntityPublicId } from '@/app/utils/entityPublicId';
import type { RolGlobal } from '@/app/types/rolesGlobales';
import {
    crearRolAdmin,
    desactivarRolAdmin,
    eliminarRolAdminDefinitivo,
    listarRolesAdminConTimeout,
    reactivarRolAdmin,
    renombrarRolAdmin,
} from '@/app/services/rolesTenantService';

const BOOTSTRAP_DIOS_TOAST_ID = 'bootstrap-dios-rol';

export function useRolesGlobalesModal(open: boolean) {
    const [roles, setRoles] = useState<RolGlobal[]>([]);
    const [loading, setLoading] = useState(false);
    const [nuevoRol, setNuevoRol] = useState('');
    const [creando, setCreando] = useState(false);

    // Sub-modal confirmación
    const [rolParaEliminar, setRolParaEliminar] = useState<RolGlobal | null>(null);
    const [procesando, setProcesando] = useState(false);

    // Edición (renombrar) y reactivación de un rol existente.
    const [editandoId, setEditandoId] = useState<string | null>(null);
    const [nombreEditado, setNombreEditado] = useState('');
    const [procesandoId, setProcesandoId] = useState<string | null>(null);

    const ultimaCargaRef = useRef(0);
    const cargarRoles = async () => {
        ultimaCargaRef.current = Date.now();
        setLoading(true);
        try {
            setRoles(await listarRolesAdminConTimeout());
        } catch (err: unknown) {
            toast.error(String((err as Error)?.message || 'Error al cargar roles globales'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // Reutiliza los datos si se cargaron hace menos de 60 s (evita recargar al reabrir el modal).
        if (open) { if (Date.now() - ultimaCargaRef.current >= 60_000) cargarRoles(); }
        else { setNuevoRol(''); setRolParaEliminar(null); }
    }, [open]);

    const handleCrear = async () => {
        const nombre = nuevoRol.trim().toUpperCase();
        if (!nombre) { toast.error('El nombre del rol es obligatorio'); return; }
        setCreando(true);
        const esBootstrapDios = esRolDiosExacto(nombre);
        if (esBootstrapDios) {
            toast.info('Inicializando DIOS, catálogos NVL y tenant SA-0001… puede tardar hasta 2 minutos.', {
                toastId: BOOTSTRAP_DIOS_TOAST_ID,
                autoClose: false,
            });
        }
        try {
            await crearRolAdmin(nombre);
            if (esBootstrapDios) toast.dismiss(BOOTSTRAP_DIOS_TOAST_ID);
            toast.success(`Rol "${nombre}" creado`);
            setNuevoRol('');
            await cargarRoles();
        } catch (err: unknown) {
            if (esBootstrapDios) toast.dismiss(BOOTSTRAP_DIOS_TOAST_ID);
            toast.error(String((err as Error)?.message || 'Error al crear rol'));
        } finally {
            setCreando(false);
        }
    };

    const handleGuardarEdicion = async (rol: RolGlobal) => {
        const id = resolveEntityPublicId(rol);
        const nombre = nombreEditado.trim().toUpperCase();
        if (!id) return;
        if (!nombre) { toast.error('El nombre del rol es obligatorio'); return; }
        if (nombre === rol.nombreRol) { setEditandoId(null); return; }
        setProcesandoId(id);
        try {
            await renombrarRolAdmin(id, nombre);
            toast.success(`Rol renombrado a "${nombre}"`);
            setEditandoId(null);
            await cargarRoles();
        } catch (err: any) {
            toast.error(String(err?.message || 'Error al actualizar rol'));
        } finally {
            setProcesandoId(null);
        }
    };

    const handleReactivar = async (rol: RolGlobal) => {
        const id = resolveEntityPublicId(rol);
        if (!id) return;
        setProcesandoId(id);
        try {
            await reactivarRolAdmin(id);
            toast.success(`Rol "${rol.nombreRol}" reactivado`);
            await cargarRoles();
        } catch (err: any) {
            toast.error(String(err?.message || 'Error al reactivar rol'));
        } finally {
            setProcesandoId(null);
        }
    };

    const handleDesactivar = async () => {
        if (!rolParaEliminar) return;
        setProcesando(true);
        try {
            await desactivarRolAdmin(rolParaEliminar);
            toast.success(`Rol "${rolParaEliminar.nombreRol}" desactivado`);
            setRolParaEliminar(null);
            await cargarRoles();
        } catch (err: any) {
            toast.error(String(err?.message || 'Error al desactivar rol'));
        } finally {
            setProcesando(false);
        }
    };

    const handleEliminarDefinitivo = async () => {
        if (!rolParaEliminar) return;
        setProcesando(true);
        try {
            await eliminarRolAdminDefinitivo(rolParaEliminar);
            toast.success(`Rol "${rolParaEliminar.nombreRol}" eliminado definitivamente`);
            setRolParaEliminar(null);
            await cargarRoles();
        } catch (err: any) {
            toast.error(String(err?.message || 'Error al eliminar rol'));
        } finally {
            setProcesando(false);
        }
    };

    return {
      roles,
      loading,
      nuevoRol,
      setNuevoRol,
      creando,
      rolParaEliminar,
      setRolParaEliminar,
      procesando,
      editandoId,
      setEditandoId,
      nombreEditado,
      setNombreEditado,
      procesandoId,
      cargarRoles,
      handleCrear,
      handleGuardarEdicion,
      handleReactivar,
      handleDesactivar,
      handleEliminarDefinitivo,
    };
}
