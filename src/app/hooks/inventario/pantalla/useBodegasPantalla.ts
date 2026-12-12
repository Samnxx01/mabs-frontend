/** @module Bodegas: lista, formulario de alta y edicion, eliminacion y catalogo de departamentos y ciudades. */
import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { toast } from "react-toastify";
import { getSeguridadListarPaisesDepartamentosCiudades } from "@/app/services/admin/inventarioService";
import * as inventarioCatalogos from '@/app/services/inventario/inventarioCatalogosFormService';
import { BodegaFormState, bodegaFormVacio, getBodegaId } from "@/app/services/inventario/inventarioFormulariosService";
import inventarioService, { type BodegaInventario } from "@/app/services/inventarioService";

type GeoDepartamentoRow = {
    departamentoId: string;
    nombre_Departamento?: string;
    ciudades?: Array<{
        ciudadId: string;
        nombre_ciudad: string;
    }>;
};

/** El catalogo geografico se pide una vez al montar; las ciudades siguen al departamento elegido. */
export function useBodegasPantalla(setSaving: Dispatch<SetStateAction<boolean>>) {
    const [bodegas, setBodegas] = useState<BodegaInventario[]>([]);
    const [bodegaForm, setBodegaForm] = useState<BodegaFormState>(bodegaFormVacio);
    const [editingBodegaId, setEditingBodegaId] = useState<string | null>(null);
    const [bodegaDeleteTarget, setBodegaDeleteTarget] = useState<BodegaInventario | null>(null);
    const [bodegaDeleteBusy, setBodegaDeleteBusy] = useState(false);
    const [bodegaDepartamentos, setBodegaDepartamentos] = useState<GeoDepartamentoRow[]>([]);
    const bodegaOptions = useMemo(() => bodegas.filter((b) => b.estado).map((bodega) => bodega.nombre), [bodegas]);
    /**
     * Carga el catálogo de departamentos y ciudades. Lo invoca `useInventario` en un efecto propio, para que
     * se ejecute después de la carga inicial y de la validación de pestañas (orden original de los efectos).
     */
    const cargarGeografia = async (): Promise<void> => {
        try {
            const location = await getSeguridadListarPaisesDepartamentosCiudades();
            setBodegaDepartamentos((location?.departamentos || []) as GeoDepartamentoRow[]);
        }
        catch (error) {
            console.error('Error cargando departamentos:', error);
            toast.error('No se pudo cargar el catálogo de departamentos y ciudades.');
        }
    };
    // Las ciudades se derivan del departamento elegido: no necesitan estado propio ni un efecto.
    const bodegaCiudades = useMemo<Array<{
        ciudadId: string;
        nombre_ciudad: string;
    }>>(() => {
        if (!bodegaForm.depId) return [];
        const dep = bodegaDepartamentos.find((d) => String(d.departamentoId) === String(bodegaForm.depId));
        return dep?.ciudades ?? [];
    }, [bodegaForm.depId, bodegaDepartamentos]);
    /**
     * Bodegas: pasa una bodega de la lista al formulario. Sin peticiones; avisa si no trae identificador.
     */
    const iniciarEdicionBodega = (doc: BodegaInventario): void => {
        const id = getBodegaId(doc);
        if (!id) {
            toast.error('La bodega no tiene un ID válido para editar. Actualiza la lista e intenta nuevamente.');
            return;
        }
        setEditingBodegaId(id);
        const principalId = doc.ciudadId || '';
        const extras = (doc.municipiosSubnodo ?? [])
            .map((m) => m.ciudadId)
            .filter((id) => String(id) !== String(principalId));
        setBodegaForm({
            nombre: doc.nombre,
            descripcion: doc.descripcion || '',
            depId: doc.departamentoId || '',
            ciudadId: principalId,
            municipiosExtra: extras,
            estado: doc.estado !== false,
        });
    };
    /**
     * Bodegas: vacía el formulario y sale de edición. Sin peticiones.
     */
    const cancelarEdicionBodega = (): void => {
        setEditingBodegaId(null);
        setBodegaForm(bodegaFormVacio());
    };
    /**
     * Bodegas: valida con prepararBodegaInventario y crea (POST /api/inventario/bodegas) o actualiza (PUT .../{id}).
     * Actualiza la lista local ordenada por nombre sin volver a pedirla; estado `saving`.
     */
    const guardarBodegaForm = async (): Promise<void> => {
        let municipiosPayload: ReturnType<typeof inventarioCatalogos.prepararBodegaInventario>;
        try {
            municipiosPayload = inventarioCatalogos.prepararBodegaInventario(bodegaForm, bodegaCiudades);
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo validar el formulario.');
            return;
        }
        try {
            setSaving(true);
            if (editingBodegaId) {
                const updated = await inventarioService.actualizarBodega(editingBodegaId, {
                    nombre: bodegaForm.nombre.trim(),
                    descripcion: bodegaForm.descripcion,
                    departamentoId: bodegaForm.depId,
                    ciudadId: bodegaForm.ciudadId,
                    municipiosSubnodo: municipiosPayload,
                    estado: bodegaForm.estado,
                });
                setBodegas((prev) => [...prev.filter((b) => getBodegaId(b) !== editingBodegaId), updated].sort((a, b) => a.nombre.localeCompare(b.nombre)));
                cancelarEdicionBodega();
                toast.success('Bodega actualizada.');
            }
            else {
                const created = await inventarioService.crearBodega({
                    nombre: bodegaForm.nombre,
                    descripcion: bodegaForm.descripcion,
                    departamentoId: bodegaForm.depId,
                    ciudadId: bodegaForm.ciudadId,
                    municipiosSubnodo: municipiosPayload,
                });
                setBodegas((prev) => [...prev, created].sort((a, b) => a.nombre.localeCompare(b.nombre)));
                setBodegaForm(bodegaFormVacio());
                toast.success('Bodega creada.');
            }
        }
        catch (error) {
            console.error('Error guardando bodega:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo guardar la bodega.');
        }
        finally {
            setSaving(false);
        }
    };
    /**
     * Bodegas: DELETE /api/inventario/bodegas/{id}, retira la fila de la lista local; estado `bodegaDeleteBusy`.
     */
    const confirmarEliminarBodega = async (): Promise<void> => {
        if (!bodegaDeleteTarget)
            return;
        const id = getBodegaId(bodegaDeleteTarget);
        if (!id) {
            toast.error('La bodega no tiene un ID válido para eliminar. Actualiza la lista e intenta nuevamente.');
            return;
        }
        try {
            setBodegaDeleteBusy(true);
            await inventarioService.eliminarBodega(id);
            setBodegas((prev) => prev.filter((b) => getBodegaId(b) !== id));
            if (editingBodegaId === id)
                cancelarEdicionBodega();
            setBodegaDeleteTarget(null);
            toast.success('Bodega eliminada.');
        }
        catch (error) {
            console.error('Error eliminando bodega:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo eliminar la bodega.');
        }
        finally {
            setBodegaDeleteBusy(false);
        }
    };
    return {
        bodegas,
        setBodegas,
        bodegaForm,
        setBodegaForm,
        editingBodegaId,
        bodegaDeleteTarget,
        setBodegaDeleteTarget,
        bodegaDeleteBusy,
        bodegaDepartamentos,
        bodegaCiudades,
        bodegaOptions,
        cargarGeografia,
        iniciarEdicionBodega,
        cancelarEdicionBodega,
        guardarBodegaForm,
        confirmarEliminarBodega,
    };
}
