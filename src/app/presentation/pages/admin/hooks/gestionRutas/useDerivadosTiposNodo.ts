import { useMemo } from 'react';
import { normalizeNodeTypeCode } from '../gestionRutasResolvers';
import { type TipoNodoRuta } from '@/app/services/routesService';
import type { useGestionRutasTiposNodo } from '../useGestionRutasTiposNodo';

type Opciones = {
  nodeTypes: TipoNodoRuta[];
  subFormCodeOptions: TipoNodoRuta[];
} & Pick<
  ReturnType<typeof useGestionRutasTiposNodo>,
  'nodeTypeForm' | 'editingNodeTypeId' | 'editingNodeTypeOrder' | 'catalogoCodigoOptions' | 'selectedPerfilCorporativoId'
>;

/** Listas y valores calculados que usan los diálogos de tipos de nodo y de subformulario. */
export function useDerivadosTiposNodo({
  nodeTypes, subFormCodeOptions, nodeTypeForm, editingNodeTypeId, editingNodeTypeOrder,
  catalogoCodigoOptions, selectedPerfilCorporativoId,
}: Opciones) {
  const nextNodeTypeOrder = useMemo(
    () => nodeTypes.reduce((max, item) => Math.max(max, Number(item?.order ?? 0)), 0) + 1,
    [nodeTypes]
  );

  const nodeTypeCodePreview = normalizeNodeTypeCode(nodeTypeForm.codigo || nodeTypeForm.nombre);
  const nodeTypeCodeExists = nodeTypes.some(
    (item) =>
      String(item?.codigo || '').trim().toUpperCase() === nodeTypeCodePreview &&
      Number(item?.order ?? 0) === (editingNodeTypeId ? editingNodeTypeOrder : nextNodeTypeOrder)
  );
  const orderFourNodeTypes = useMemo(
    () => subFormCodeOptions.filter((t) => t.estado !== false && Number(t.order ?? 0) === 4),
    [subFormCodeOptions]
  );
  const nodeTypeRowsByFilteredCode = useMemo(
    () => [...nodeTypes].sort((a, b) => Number(a?.order ?? 0) - Number(b?.order ?? 0)),
    [nodeTypes]
  );
  const getNodeTypeHierarchyByCode = (item: TipoNodoRuta): string => {
    const currentOrder = Number(item?.order ?? 0);
    return nodeTypeRowsByFilteredCode
      .filter((row) => Number(row?.order ?? 0) <= currentOrder)
      .sort((a, b) => Number(a?.order ?? 0) - Number(b?.order ?? 0))
      .map((row) => String(row?.nombre || row?.codigo || '').trim())
      .filter(Boolean)
      .join(' > ');
  };

  const filteredNodeTypeCodeOptions = useMemo(() => {
    if (!selectedPerfilCorporativoId) return catalogoCodigoOptions;
    return catalogoCodigoOptions.filter((item) => {
      if (item.source === 'catalogo') return true;
      return String(item.perfilCorporativoId || '') === String(selectedPerfilCorporativoId || '');
    });
  }, [catalogoCodigoOptions, selectedPerfilCorporativoId]);

  return {
    nextNodeTypeOrder,
    nodeTypeCodePreview,
    nodeTypeCodeExists,
    orderFourNodeTypes,
    nodeTypeRowsByFilteredCode,
    getNodeTypeHierarchyByCode,
    filteredNodeTypeCodeOptions,
  };
}
