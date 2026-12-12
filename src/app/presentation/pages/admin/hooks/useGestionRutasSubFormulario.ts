import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { createRoute, type Route, type TipoNodoRuta } from '@/app/services/routesService';
import { resolveNodeTypeId, resolveRouteId, normalizePath } from './gestionRutasResolvers';
import type { SubFormFormState } from './gestionRutasTipos';

/** Dependencias que el hook principal de Gestión de Rutas le entrega al modal de subformulario. */
interface SubFormularioDeps {
  routes: Route[];
  subFormParentOptions: Route[];
  orderFourNodeTypes: TipoNodoRuta[];
  getTypeById: (id?: string | null) => TipoNodoRuta | undefined;
  notifyRoutesUpdated: () => void;
  loadRoutes: () => Promise<void>;
}

const SUBFORM_VACIO: SubFormFormState = {
  name: '',
  padreId: '',
  tipoNodoId: '',
  component: '',
  path: '',
  accessType: [],
  acciones: [],
};

/**
 * Estado y acciones del modal de creación de subformularios (nivel 4) de Gestión de Rutas:
 * abrir con el padre único preseleccionado, cerrar, validar y crear la ruta.
 */
export function useGestionRutasSubFormulario({
  routes,
  subFormParentOptions,
  orderFourNodeTypes,
  getTypeById,
  notifyRoutesUpdated,
  loadRoutes,
}: SubFormularioDeps) {
  const [subFormParentSearch, setSubFormParentSearch] = useState<string>('');
  const [isSubFormModalOpen, setIsSubFormModalOpen] = useState<boolean>(false);
  const [subFormSubmitting, setSubFormSubmitting] = useState<boolean>(false);
  const [subFormData, setSubFormData] = useState<SubFormFormState>(SUBFORM_VACIO);

  /** Vacía los datos del formulario del subformulario. */
  const resetSubFormData = (): void => {
    setSubFormData({ ...SUBFORM_VACIO, accessType: [], acciones: [] });
  };

  /** Abre el modal; si hay un solo formulario padre o un solo tipo de nodo, los deja elegidos. */
  const openSubFormModal = (): void => {
    setSubFormParentSearch('');
    const onlyParent = subFormParentOptions.length === 1 ? resolveRouteId(subFormParentOptions[0]) : '';
    const defaultTipoNodoId = orderFourNodeTypes.length === 1 ? resolveNodeTypeId(orderFourNodeTypes[0]) : '';
    const prefixPath = onlyParent
      ? normalizePath(routes.find((r) => resolveRouteId(r) === onlyParent)?.path || '') + '/'
      : '';
    setSubFormData({ name: '', padreId: onlyParent, tipoNodoId: defaultTipoNodoId, component: '', path: prefixPath, accessType: [], acciones: [] });
    setIsSubFormModalOpen(true);
  };

  /** Cierra el modal y limpia búsqueda y formulario. */
  const closeSubFormModal = (): void => {
    setIsSubFormModalOpen(false);
    setSubFormParentSearch('');
    resetSubFormData();
  };

  /** Valida los datos y crea la ruta del subformulario bajo su formulario padre. */
  const handleSubmitSubForm = async (e: FormEvent): Promise<void> => {
    e.preventDefault();

    const selectedSubFormType = orderFourNodeTypes.length === 1
      ? orderFourNodeTypes[0]
      : getTypeById(subFormData.tipoNodoId);
    if (orderFourNodeTypes.length > 0 && !selectedSubFormType) {
      toast.error('Selecciona el tipo de nodo a consumir para el subformulario');
      return;
    }
    if (!subFormData.name.trim()) { toast.error('El nombre es obligatorio'); return; }
    if (!subFormData.padreId) { toast.error('Selecciona el formulario padre'); return; }
    if (!subFormData.component.trim()) { toast.error('El componente es obligatorio para el subformulario'); return; }
    if (!subFormData.path.trim()) { toast.error('La ruta es obligatoria'); return; }

    const formularioPadre = routes.find((r) => resolveRouteId(r) === subFormData.padreId);
    if (!formularioPadre) { toast.error('Formulario padre no encontrado'); return; }

    const path = normalizePath(subFormData.path);

    try {
      setSubFormSubmitting(true);
      await createRoute({
        name: subFormData.name.trim(),
        path,
        component: subFormData.component.trim(),
        layout: formularioPadre.layout || 'AdminLayout',
        tipoNodo: selectedSubFormType ? String(selectedSubFormType.codigo || '') : '',
        tipoNodoId: selectedSubFormType ? resolveNodeTypeId(selectedSubFormType) : undefined,
        padreId: subFormData.padreId,
        heredaDeRuta: null,
        mostrarEnSidebar: true,
        mostrarEnMenuUsuario: false,
        tiquetaNavb: null,
        menuUsuarioLabel: '',
        menuUsuarioOrder: 0,
        accessType: subFormData.accessType,
      });
      toast.success('SubFormulario creado correctamente');
      closeSubFormModal();
      notifyRoutesUpdated();
      await loadRoutes();
    } catch (error: unknown) {
      console.error('Error creando SubFormulario:', error);
      toast.error((error as Error)?.message || 'Error creando SubFormulario');
    } finally {
      setSubFormSubmitting(false);
    }
  };

  return {
    subFormParentSearch,
    setSubFormParentSearch,
    isSubFormModalOpen,
    subFormSubmitting,
    subFormData,
    setSubFormData,
    resetSubFormData,
    openSubFormModal,
    closeSubFormModal,
    handleSubmitSubForm,
  };
}
