import { useState, useEffect, useRef } from 'react';
import {
    crearRolAdmin, desactivarRolAdmin, eliminarRolAdminDefinitivo,
    listarRolesAdminConTimeout, reactivarRolAdmin, renombrarRolAdmin,
} from '@/app/services/rolesTenantService';
import { toast } from 'react-toastify';
import { esRolDiosExacto } from '@/app/utils/esDios';
import { resolveEntityPublicId } from '@/app/utils/entityPublicId';

const BOOTSTRAP_DIOS_TOAST_ID = 'bootstrap-dios-rol';

export interface RolGlobal {
    iud?: string;
    _id?: string;
    nombreRol: string;
    estado: boolean;
}


/** Coordina operaciones de roles globales, cache local y avisos del bootstrap. */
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

    const ultimaCargaRef = useRef<number | null>(null);
    const solicitudRef = useRef(0);
    const activoRef = useRef(false);
    const creacionEnCurso = useRef(false);
    // Al abrir se apaga un indicador que hubiera quedado de la apertura anterior; al cerrar se limpia el borrador.
    const [openPrevio, setOpenPrevio] = useState(open);
    if (openPrevio !== open) {
        setOpenPrevio(open);
        if (open) setLoading(false);
        else { setNuevoRol(''); setRolParaEliminar(null); }
    }
    const cargarRoles = async () => {
        if (!activoRef.current) return;
        const solicitud = ++solicitudRef.current;
        setLoading(true);
        try {
            const lista = await listarRolesAdminConTimeout();
            if (!activoRef.current || solicitud !== solicitudRef.current) return;
            setRoles(lista);
            // Solo un resultado exitoso inicia el TTL; un error permite reintentar al reabrir.
            ultimaCargaRef.current = Date.now();
        } catch (err: unknown) {
            if (activoRef.current && solicitud === solicitudRef.current) {
                ultimaCargaRef.current = null;
                toast.error(String((err as Error)?.message || 'Error al cargar roles globales'));
            }
        } finally {
            if (activoRef.current && solicitud === solicitudRef.current) setLoading(false);
        }
    };

    /** Relee tras un cambio. Con el diálogo ya cerrado no se pide, pero la caché queda vencida. */
    const recargarTrasCambio = () => {
        ultimaCargaRef.current = null;
        return cargarRoles();
    };

    useEffect(() => {
        activoRef.current = open;
        // Reutiliza los datos si se cargaron hace menos de 60 s (evita recargar al reabrir el modal).
        if (open && (ultimaCargaRef.current === null || Date.now() - ultimaCargaRef.current >= 60_000)) void cargarRoles();
        // El contador del ref se invalida al limpiar el efecto; no es un nodo del DOM.
        const solicitudRefCierre = solicitudRef; return () => { activoRef.current = false; ++solicitudRefCierre.current; };
    }, [open]);

    const handleCrear = async () => {
        if (creacionEnCurso.current) return;
        const nombre = nuevoRol.trim().toUpperCase();
        if (!nombre) { toast.error('El nombre del rol es obligatorio'); return; }
        // Evita solicitudes duplicadas incluso antes del siguiente render del botón.
        creacionEnCurso.current = true;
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
            await recargarTrasCambio();
        } catch (err: unknown) {
            if (esBootstrapDios) toast.dismiss(BOOTSTRAP_DIOS_TOAST_ID);
            toast.error(String((err as Error)?.message || 'Error al crear rol'));
        } finally {
            creacionEnCurso.current = false;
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
            await recargarTrasCambio();
        } catch (err: unknown) {
            toast.error((err as { message?: string } | null)?.message || 'Error al actualizar rol');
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
            await recargarTrasCambio();
        } catch (err: unknown) {
            toast.error((err as { message?: string } | null)?.message || 'Error al reactivar rol');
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
            await recargarTrasCambio();
        } catch (err: unknown) {
            toast.error((err as { message?: string } | null)?.message || 'Error al desactivar rol');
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
            await recargarTrasCambio();
        } catch (err: unknown) {
            toast.error((err as { message?: string } | null)?.message || 'Error al eliminar rol');
        } finally {
            setProcesando(false);
        }
    };

    return { roles, loading, nuevoRol, setNuevoRol, creando, rolParaEliminar, setRolParaEliminar, procesando, editandoId, setEditandoId, nombreEditado, setNombreEditado, procesandoId, cargarRoles, handleCrear, handleGuardarEdicion, handleReactivar, handleDesactivar, handleEliminarDefinitivo };
}
