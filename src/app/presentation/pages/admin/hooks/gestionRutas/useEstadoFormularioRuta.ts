import { useRef, useState } from 'react';
import { type Route, type CreateRouteDto } from '@/app/services/routesService';
import { NodeTypeRef } from '../gestionRutasTipos';

/** Estado del modal de ruta: apertura, selecciones de jerarquía y borrador del formulario. */
export function useEstadoFormularioRuta() {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingRoute, setEditingRoute] = useState<Route | null>(null);
  const [creationType, setCreationType] = useState<NodeTypeRef>('');
  const [selectedSuiteIdForForm, setSelectedSuiteIdForForm] = useState<string>('');
  const [selectedSuiteIdForSubForm, setSelectedSuiteIdForSubForm] = useState<string>('');
  const [selectedModuloIdForSubForm, setSelectedModuloIdForSubForm] = useState<string>('');
  const [parentSelectSearch, setParentSelectSearch] = useState<string>('');
  const [, setSuiteSelectSearch] = useState<string>('');
  const [formularioPadreId, setFormularioPadreId] = useState<string>('');
  const [editHierarchyTouched, setEditHierarchyTouched] = useState<boolean>(false);
  const initialEditHierarchyRef = useRef<{ suiteId: string; padreId: string }>({ suiteId: '', padreId: '' });

  const [formData, setFormData] = useState<CreateRouteDto>({
    name: '',
    path: '',
    component: '',
    layout: 'AdminLayout',
    tipoNodo: '',
    tipoNodoId: '',
    padreId: null,
    heredaDeRuta: null,
    mostrarEnNavbarPublico: false,
    mostrarEnSidebar: false,
    mostrarEnMenuUsuario: false,
    tiquetaNavb: null,
    menuUsuarioLabel: '',
    menuUsuarioOrder: 0,
    accessType: [],
    acciones: [],
  });

  return {
    isModalOpen,
    setIsModalOpen,
    editingRoute,
    setEditingRoute,
    creationType,
    setCreationType,
    selectedSuiteIdForForm,
    setSelectedSuiteIdForForm,
    selectedSuiteIdForSubForm,
    setSelectedSuiteIdForSubForm,
    selectedModuloIdForSubForm,
    setSelectedModuloIdForSubForm,
    parentSelectSearch,
    setParentSelectSearch,
    setSuiteSelectSearch,
    formularioPadreId,
    setFormularioPadreId,
    editHierarchyTouched,
    setEditHierarchyTouched,
    initialEditHierarchyRef,
    formData,
    setFormData,
  };
}
