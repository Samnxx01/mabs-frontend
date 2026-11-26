import { useState } from 'react';
import { toast } from 'react-toastify';
import {
    actualizarDominio,
    crearDominio,
    eliminarDominio,
    listarDominios as listarDominiosApi,
    sincronizarDominio,
} from '@/app/services/dominiosService';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';

/**
 * Módulos del tenant sobre los que un dominio puede tener "bypass" (acceso sin pasar por la política normal).
 * Los valores se envían tal cual al backend, siempre en mayúsculas.
 */
export const BYPASS_DOMINIOS_OPCIONES = ['RUTAS', 'DOMINIOS', 'REFERIDOS', 'VENTAS', 'COMISIONES', 'ROLES_CORPORATIVOS'] as const;

/**
 * Devuelve los bypass declarados explícitamente en un dominio, normalizados (trim + mayúsculas) y
 * limitados a los módulos válidos de {@link BYPASS_DOMINIOS_OPCIONES}.
 *
 * @param doc - Dominio con su lista `bypassDominios` (puede venir vacía o sin definir).
 * @returns Bypass válidos; lista vacía si el dominio no declara ninguno.
 */
export function bypassDominiosExplicitos(doc: { bypassDominios?: string[] }) {
    return (doc.bypassDominios ?? [])
        .map((d) => String(d || '').trim().toUpperCase())
        .filter((d) => (BYPASS_DOMINIOS_OPCIONES as readonly string[]).includes(d));
}

/**
 * Calcula los bypass que debe mostrar un dominio: los explícitos si existen; si no, los que se deducen de su
 * etiqueta (p. ej. una etiqueta que contiene "RUTAS" implica el bypass RUTAS); y, si nada coincide, todos.
 *
 * @param doc - Dominio con `bypassDominios` y/o `etiquetas`.
 * @returns Lista de bypass a mostrar/editar (nunca vacía).
 */
export function inferirBypassDominiosDominio(doc: { bypassDominios?: string[]; etiquetas?: string }) {
    const explicitos = bypassDominiosExplicitos(doc);
    if (explicitos.length) return explicitos;
    const etiqueta = String(doc.etiquetas || '').trim().toUpperCase();
    const matched = BYPASS_DOMINIOS_OPCIONES.filter((d) => etiqueta.includes(d));
    if (matched.length) return [...matched];
    return [...BYPASS_DOMINIOS_OPCIONES];
}

/**
 * Estado y acciones del gestor de dominios del tenant (listar, crear, editar bypass, sincronizar, eliminar).
 * @param scope Alcance de la jerarquía del usuario; SUPER_ADMIN elimina, el resto desactiva.
 */
export function useDominiosTenant(scope: string | null) {
    // Estado del modal de dominios: alta, listado, edición de bypass y acciones por fila.
    // ─── Dominios ─────────────────────────────────────────────────────────────
    const [modalDominios, setModalDominios] = useState(false);
    const [dominioForm, setDominioForm] = useState({ etiquetas: '', proovedor: '', dominio: '' });
    const [creandoDominio, setCreandoDominio] = useState(false);
    const [dominiosList, setDominiosList] = useState<any[]>([]);
    const [cargandoDominios, setCargandoDominios] = useState(false);
    // Los dominios nacen inactivos: se muestran por defecto para poder activarlos.
    const [mostrarDesactivados, setMostrarDesactivados] = useState(true);
    const [dominioEditOpen, setDominioEditOpen] = useState(false);
    const [dominioEditId, setDominioEditId] = useState('');
    const [dominioEditForm, setDominioEditForm] = useState({
        etiquetas: '',
        proovedor: '',
        dominio: '',
        bypassDominios: [] as string[],
    });
    const [guardandoDominioEdit, setGuardandoDominioEdit] = useState(false);

        /**
         * Carga el listado de dominios en `dominiosList`. Un "no se encontraron dominios" se muestra como lista vacía
         * (lo resuelve el servicio); cualquier otro error se informa con un toast.
         *
         * @param incluirDesactivados - `true` trae también los inactivos; por defecto solo los activos.
         */
    const listarDominios = async (incluirDesactivados = mostrarDesactivados) => {
        setCargandoDominios(true);
        try {
            setDominiosList(await listarDominiosApi(incluirDesactivados));
        } catch (err: any) {
            toast.error(String(err?.message || 'Error al listar dominios'));
        } finally {
            setCargandoDominios(false);
        }
    };

    const [sincronizandoId, setSincronizandoId] = useState<string | null>(null);
    const [eliminandoId, setEliminandoId] = useState<string | null>(null);

        /**
         * Elimina (SUPER_ADMIN) o desactiva (resto de alcances) un dominio, previa confirmación del usuario,
         * y recarga el listado respetando el filtro de activos/inactivos.
         *
         * @param d - Fila del dominio seleccionado.
         */
    const handleEliminarDominio = async (d: any) => {
        const id = resolveEntityPublicId(d);
        const esSA = scope === 'SUPER_ADMIN';
        const accion = esSA ? 'eliminar' : 'desactivar';
        if (!window.confirm(`¿${esSA ? 'Eliminar' : 'Desactivar'} dominio "${d?.etiquetas}"?`)) return;
        setEliminandoId(id);
        try {
            await eliminarDominio(id);
            toast.success(`Dominio ${accion === 'eliminar' ? 'eliminado' : 'desactivado'} correctamente`);
            await listarDominios(mostrarDesactivados);
        } catch (err: any) {
            toast.error(String(err?.message || err?.msg || `Error al ${accion} dominio`));
        } finally {
            setEliminandoId(null);
        }
    };

        /** Activa un dominio inactivo (el backend revalida el valor) y recarga el listado. */
    const handleActivarDominio = async (d: any) => {
        const id = resolveEntityPublicId(d);
        if (!id) return;
        try {
            await actualizarDominio(id, {
                etiquetas: String(d?.etiquetas || ''),
                proovedor: String(d?.proovedor || ''),
                bypassDominios: bypassDominiosExplicitos(d),
                estadoDominio: true,
            });
            toast.success('Dominio activado');
            await listarDominios(mostrarDesactivados);
        } catch (err: any) {
            toast.error(String(err?.message || err?.msg || 'Error al activar dominio'));
        }
    };

        /**
         * Sincroniza un dominio con la URL de producción y recarga el listado.
         *
         * @param id - Identificador público del dominio.
         */
    const handleSincronizarDominio = async (id: string) => {
        const normId = normalizePublicIdForApi(id);
        setSincronizandoId(normId);
        try {
            await sincronizarDominio(normId);
            toast.success('Dominio sincronizado con la URL de producción');
            await listarDominios();
        } catch (err: any) {
            toast.error(String(err?.message || err?.msg || 'Error al sincronizar dominio'));
        } finally {
            setSincronizandoId(null);
        }
    };

        /**
         * Valida el formulario de alta (etiqueta, proveedor y dominio son obligatorios), crea el dominio,
         * limpia el formulario y recarga el listado.
         */
    const handleCrearDominio = async () => {
        const etiquetas = dominioForm.etiquetas.trim();
        const proovedor = dominioForm.proovedor.trim();
        const dominio = dominioForm.dominio.trim();
        if (!etiquetas) { toast.error('La etiqueta es obligatoria'); return; }
        if (!proovedor) { toast.error('El proveedor es obligatorio'); return; }
        if (!dominio) { toast.error('El dominio es obligatorio'); return; }
        setCreandoDominio(true);
        try {
            await crearDominio({ etiquetas, proovedor, dominio });
            toast.success('Dominio creado correctamente');
            setDominioForm({ etiquetas: '', proovedor: '', dominio: '' });
            await listarDominios();
        } catch (err: any) {
            toast.error(String(err?.message || err?.msg || 'Error al crear dominio'));
        } finally {
            setCreandoDominio(false);
        }
    };

        /**
         * Abre el diálogo de edición precargando etiqueta, proveedor y bypass del dominio (los explícitos o los inferidos).
         *
         * @param d - Fila del dominio a editar; si no tiene identificador público no hace nada.
         */
    const abrirEditarDominio = (d: any) => {
        const id = resolveEntityPublicId(d) || '';
        if (!id) return;
        const explicitos = bypassDominiosExplicitos(d);
        setDominioEditId(id);
        setDominioEditForm({
            etiquetas: String(d?.etiquetas || ''),
            proovedor: String(d?.proovedor || ''),
            dominio: String(d?.dominio || ''),
            bypassDominios: explicitos.length ? explicitos : inferirBypassDominiosDominio(d),
        });
        setDominioEditOpen(true);
    };

        /**
         * Activa o desactiva un módulo de bypass en el formulario de edición.
         *
         * @param valor - Módulo de {@link BYPASS_DOMINIOS_OPCIONES}; se normaliza a mayúsculas.
         */
    const toggleBypassDominioEdit = (valor: string) => {
        const normalizado = valor.trim().toUpperCase();
        setDominioEditForm((prev) => {
            const tiene = prev.bypassDominios.includes(normalizado);
            return {
                ...prev,
                bypassDominios: tiene
                    ? prev.bypassDominios.filter((d) => d !== normalizado)
                    : [...prev.bypassDominios, normalizado],
            };
        });
    };

        /** Marca todos los módulos de bypass disponibles en el formulario de edición. */
    const seleccionarTodosBypassEdit = () => {
        setDominioEditForm((prev) => ({ ...prev, bypassDominios: [...BYPASS_DOMINIOS_OPCIONES] }));
    };

        /** Quita todos los módulos de bypass del formulario de edición. */
    const limpiarBypassEdit = () => {
        setDominioEditForm((prev) => ({ ...prev, bypassDominios: [] }));
    };

        /**
         * Valida (etiqueta y proveedor obligatorios) y guarda los cambios del dominio en edición; cierra el diálogo
         * y recarga el listado.
         */
    const handleGuardarDominioEdit = async () => {
        const etiquetas = dominioEditForm.etiquetas.trim();
        const proovedor = dominioEditForm.proovedor.trim();
        const dominio = dominioEditForm.dominio.trim();
        if (!dominio) { toast.error('El dominio es obligatorio'); return; }
        if (!etiquetas) { toast.error('La etiqueta es obligatoria'); return; }
        if (!proovedor) { toast.error('El proveedor es obligatorio'); return; }
        if (!dominioEditId) return;
        setGuardandoDominioEdit(true);
        try {
            await actualizarDominio(dominioEditId, {
                etiquetas,
                proovedor,
                dominio,
                bypassDominios: dominioEditForm.bypassDominios,
            });
            toast.success('Dominio actualizado');
            setDominioEditOpen(false);
            await listarDominios(mostrarDesactivados);
        } catch (err: any) {
            toast.error(String(err?.message || err?.msg || 'Error al actualizar dominio'));
        } finally {
            setGuardandoDominioEdit(false);
        }
    };

    return {
        modalDominios,
        setModalDominios,
        dominioForm,
        setDominioForm,
        creandoDominio,
        dominiosList,
        cargandoDominios,
        mostrarDesactivados,
        setMostrarDesactivados,
        dominioEditOpen,
        setDominioEditOpen,
        dominioEditForm,
        setDominioEditForm,
        guardandoDominioEdit,
        sincronizandoId,
        eliminandoId,
        listarDominios,
        handleEliminarDominio,
        handleActivarDominio,
        handleSincronizarDominio,
        handleCrearDominio,
        abrirEditarDominio,
        toggleBypassDominioEdit,
        seleccionarTodosBypassEdit,
        limpiarBypassEdit,
        handleGuardarDominioEdit,
    };
}
