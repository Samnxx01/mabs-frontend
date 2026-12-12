import { useState, useEffect, useMemo, useRef } from 'react';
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


/** Coordina lectura y acciones del modal mediante services; no contiene JSX. */
export function useRolesCorporativosModal(open: boolean) {
    const [roles, setRoles] = useState<RolCorporativo[]>([]);
    const [loading, setLoading] = useState(false);
    const [nuevoRol, setNuevoRol] = useState('');
    const [corporativos, setCorporativos] = useState<Awaited<ReturnType<typeof listarCorporativosParaRol>>>([]);
    const [corporativoId, setCorporativoId] = useState('');
    const [corporativoEditado, setCorporativoEditado] = useState('');
    const [creando, setCreando] = useState(false);
    // Edición (renombrar) y desactivación de un rol existente.
    const [editandoId, setEditandoId] = useState<string | null>(null);
    const [nombreEditado, setNombreEditado] = useState('');
    const [confirmarDesactivarId, setConfirmarDesactivarId] = useState<string | null>(null);
    const [procesandoId, setProcesandoId] = useState<string | null>(null);
    const aperturaActiva = useRef(false);
    const solicitudRoles = useRef(0);
    const solicitudCorporativos = useRef(0);
    const creacionEnCurso = useRef(false);

    const cargarRoles = async () => {
        if (!aperturaActiva.current) return;
        const solicitud = ++solicitudRoles.current;
        setLoading(true);
        try {
            const lista: RolCorporativo[] = await listarRolesCorporativos();
            if (aperturaActiva.current && solicitud === solicitudRoles.current) setRoles(lista);
        } catch {
            if (aperturaActiva.current && solicitud === solicitudRoles.current) toast.error('Error al cargar roles corporativos');
        } finally {
            if (aperturaActiva.current && solicitud === solicitudRoles.current) setLoading(false);
        }
    };

    useEffect(() => {
        aperturaActiva.current = open;
        // Releer el alcance del servidor cada vez que se abre el formulario.
        if (open) {

            // eslint-disable-next-line react-hooks/set-state-in-effect -- Al abrir el formulario se relee el alcance del servidor; cargarRoles valida refs de vigencia/solicitud y marca loading antes de pedir, no ajustable en render sin leer refs.
            void cargarRoles();
            const solicitud = ++solicitudCorporativos.current;
            void listarCorporativosParaRol().then((lista) => {
                if (!aperturaActiva.current || solicitud !== solicitudCorporativos.current) return;
                setCorporativos(lista);
                setCorporativoId(lista.length === 1 ? resolveEntityPublicId(lista[0]) : '');
            }).catch((e) => {
                if (aperturaActiva.current && solicitud === solicitudCorporativos.current) toast.error(e.message);
            });
        } else {
            setNuevoRol('');
            setEditandoId(null);
            setConfirmarDesactivarId(null);
        }
        // Invalida resultados de la apertura anterior, también al desmontar o en StrictMode.
        const rolesCierre = solicitudRoles, corporativosCierre = solicitudCorporativos; // contadores, no nodos del DOM
        return () => {
            aperturaActiva.current = false;
            ++rolesCierre.current;
            ++corporativosCierre.current;
        };
    }, [open]);

    const handleCrear = async () => {
        if (creacionEnCurso.current) return;
        const nombre = nuevoRol.trim().toUpperCase();
        if (!nombre) { toast.error('El nombre del rol es obligatorio'); return; }
        if (!corporativoId) { toast.error('Selecciona el corporativo del rol'); return; }
        // El bloqueo síncrono cubre dos eventos antes de que React deshabilite el botón.
        creacionEnCurso.current = true;
        setCreando(true);
        try {
            const body: Record<string, string> = { rol: nombre };
            if (corporativoId) body.tenantCorporativoId = corporativoId;

            await crearRolCorporativo(body);
            toast.success(`Rol corporativo "${nombre}" creado`);
            setNuevoRol('');
            await cargarRoles();
        } catch (err: unknown) {
            toast.error((err as { message?: string } | null)?.message || 'Error al crear rol corporativo');
        } finally {
            creacionEnCurso.current = false;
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
        } catch (err: unknown) {
            toast.error((err as { message?: string } | null)?.message || 'Error al actualizar rol corporativo');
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
        } catch (err: unknown) {
            toast.error((err as { message?: string } | null)?.message || 'Error al desactivar rol corporativo');
        } finally {
            setProcesandoId(null);
        }
    };

    // Se construye una vez por lista; conserva la primera coincidencia igual que find.
    const corporativosPorId = useMemo(() => {
        const indice = new Map<string, (typeof corporativos)[number]>();
        for (const corporativo of corporativos) {
            const id = resolveEntityPublicId(corporativo);
            if (!indice.has(id)) indice.set(id, corporativo);
        }
        return indice;
    }, [corporativos]);

    return {
        roles, loading, nuevoRol, setNuevoRol, corporativos, corporativoId, setCorporativoId,
        corporativoEditado, setCorporativoEditado, creando, editandoId, setEditandoId,
        nombreEditado, setNombreEditado, confirmarDesactivarId, setConfirmarDesactivarId,
        procesandoId, cargarRoles, handleCrear, handleGuardarEdicion, handleDesactivar, corporativosPorId,
    };
}
