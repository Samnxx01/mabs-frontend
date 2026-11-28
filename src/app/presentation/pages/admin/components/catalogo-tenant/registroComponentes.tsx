/**
 * Registro de componentes disponibles para los endpoints del catálogo. El registro del backend guarda solo el nombre.
 * Para agregar un componente nuevo: créalo y súmalo aquí; aparece solo en las listas del administrador.
 */
import type { ComponentType } from 'react';
import DominiosRegistradosSelect from '../dominios/DominiosRegistradosSelect';
import { dominioAFormulario } from '../dominios/dominioFormulario';
import { NvlGlobalCrearHelpButton } from '../../gobernanza/NvlGlobalCrearHelpButton';
import { BarraParametrizarNvl, CampoSecuenciaNvl, CampoSelectNvl, type PropsCampo } from './CamposNvl';
import { TablaNvlGlobal } from './TablaNvlGlobal';
import type { ParametrizacionCatologTenantEstado } from '@/app/presentation/pages/admin/hooks/useParametrizacionCatologTenant';

type PropsVista = { ctx: ParametrizacionCatologTenantEstado };

/** Componente «select-dominio»: elige un dominio registrado y precarga el formulario. */
function CampoSelectDominio({ ctx, field, eid }: PropsCampo): React.ReactElement {
  const { getField, loading, dominiosRevision, setFieldValues, setResult } = ctx;
  return (
    <DominiosRegistradosSelect value={getField(eid, field.name)} disabled={Boolean(loading[eid])} revision={dominiosRevision}
      onSelect={(dominio) => {
        setFieldValues((prev) => ({ ...prev, [eid]: dominioAFormulario(dominio) }));
        setResult((prev) => ({ ...prev, [eid]: '' }));
      }} />
  );
}

export const COMPONENTES_CAMPO: Record<string, ComponentType<PropsCampo>> = {
  'select-dominio': CampoSelectDominio,
  'select-nvl-catalogo': CampoSelectNvl,
  'secuencia-nvl': CampoSecuenciaNvl,
};

export const VISTAS_RESPUESTA: Record<string, ComponentType<PropsVista>> = {
  'tabla-nvl-global': TablaNvlGlobal,
};

export const BARRAS_ACCION: Record<string, ComponentType<PropsVista>> = {
  'parametrizar-nvl': BarraParametrizarNvl,
};

export const AYUDAS: Record<string, ComponentType> = {
  'ayuda-nvl-global': NvlGlobalCrearHelpButton,
};

/** Opciones que el administrador puede asignar a cada comportamiento. */
export const OPCIONES_COMPORTAMIENTO: Array<{ clave: string; label: string; opciones: string[] }> = [
  { clave: 'vistaRespuesta', label: 'Vista de la respuesta', opciones: Object.keys(VISTAS_RESPUESTA) },
  { clave: 'barra', label: 'Barra de acciones', opciones: Object.keys(BARRAS_ACCION) },
  { clave: 'ayuda', label: 'Botón de ayuda', opciones: Object.keys(AYUDAS) },
  { clave: 'ejecutor', label: 'Forma de ejecutar', opciones: ['crear-nvl-global', 'actualizar-dominio'] },
  { clave: 'alAbrir', label: 'Al abrir', opciones: ['precargar-nvl'] },
  { clave: 'alTerminar', label: 'Al terminar', opciones: ['refrescar-secuencia'] },
  { clave: 'restringido', label: 'Restringido a', opciones: ['SUPER_ADMIN_RAIZ'] },
];
