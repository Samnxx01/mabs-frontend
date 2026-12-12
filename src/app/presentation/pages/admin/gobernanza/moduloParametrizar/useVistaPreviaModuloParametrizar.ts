import { useMemo } from 'react';
import type { getGobernanzaModuloCatalogoLocal } from '../gobernanzaModulosCatalog';
import type {
  GobernanzaFormularioDetalleApi,
  GobernanzaModuloConfigApi,
  GobernanzaModuloTipoApi,
} from '../gobernanzaModuloApiTypes';
import {
  accionesUpsertDesdeCatalogo,
  filtrarAccionesFormularioSeleccionadas,
  previewAccionesMenuDesdeCatalogoDinamico,
} from '../gobernanzaModuloSeedPayload';
import {
  accionesCatalogDesdeConfig,
  buildConfigsOpciones,
  buildDescripcionesOpciones,
  buildTitulosOpciones,
  type buildAccionesPublicablesParametrizar,
} from '../gobernanzaModuloParametrizarOpciones';
import { normalizarGobernanzaRutaId, normalizarGobernanzaTipoId } from '../gobernanzaActionIds';
import { motivoGuardadoBloqueado, type RutaModulo } from './reglasModuloParametrizar';

type Opciones = {
  moduloSlug: string;
  catalogoLocal: ReturnType<typeof getGobernanzaModuloCatalogoLocal>;
  label: string;
  description: string;
  rutaId: string;
  tipoId: string;
  tipoSectionFiltro: string;
  configSlug: string;
  rutas: RutaModulo[];
  rutaSeleccionada: RutaModulo | null;
  formularioDetalle: GobernanzaFormularioDetalleApi | null;
  tipoSeleccionado: GobernanzaModuloTipoApi | null;
  configSeleccionada: GobernanzaModuloConfigApi | null;
  configPorRuta: GobernanzaModuloConfigApi | null;
  componenteActivo: string;
  moduloConfigs: GobernanzaModuloConfigApi[];
  moduloTipos: GobernanzaModuloTipoApi[];
  accionesPublicables: ReturnType<typeof buildAccionesPublicablesParametrizar>;
  accionesSeleccionadas: Record<string, boolean>;
  accionesPublicadas: Array<{ id: string; method: string }>;
};

/** Datos derivados que muestra el modal: opciones de los selectores, resumen de vinculación y vista previa. */
export function useVistaPreviaModuloParametrizar({
  moduloSlug, catalogoLocal, label, description, rutaId, tipoId, tipoSectionFiltro, configSlug, rutas, rutaSeleccionada,
  formularioDetalle, tipoSeleccionado, configSeleccionada, configPorRuta, componenteActivo, moduloConfigs, moduloTipos,
  accionesPublicables, accionesSeleccionadas, accionesPublicadas,
}: Opciones) {
  const configsOpciones = useMemo(() => buildConfigsOpciones(moduloConfigs), [moduloConfigs]);

  const titulosOpciones = useMemo(() => {
    const base = buildTitulosOpciones(moduloConfigs, catalogoLocal, rutas, formularioDetalle);
    const actual = label.trim();
    if (!actual || base.some((o) => o.value === actual)) return base;
    return [{ value: actual, label: actual, hint: 'Valor actual' }, ...base];
  }, [moduloConfigs, catalogoLocal, rutas, formularioDetalle, label]);

  const descripcionesOpciones = useMemo(() => {
    const base = buildDescripcionesOpciones(moduloConfigs, catalogoLocal, label);
    const actual = description.trim();
    if (!actual || base.some((o) => o.value === actual)) return base;
    return [{ value: actual, label: actual, hint: 'Valor actual' }, ...base];
  }, [moduloConfigs, catalogoLocal, label, description]);

  const accionesElegidas = useMemo(
    () => filtrarAccionesFormularioSeleccionadas(accionesPublicables, accionesSeleccionadas),
    [accionesPublicables, accionesSeleccionadas]
  );

  const accionesPayloadPreview = useMemo(
    () =>
      accionesUpsertDesdeCatalogo(
        accionesPublicables,
        accionesElegidas.map((a) => a.accionId),
        moduloConfigs
      ),
    [accionesPublicables, accionesElegidas, moduloConfigs]
  );

  const accionesMenuPreview = useMemo(
    () =>
      previewAccionesMenuDesdeCatalogoDinamico(
        accionesPublicables,
        accionesElegidas.map((a) => a.accionId),
        moduloConfigs
      ),
    [accionesPublicables, accionesElegidas, moduloConfigs]
  );

  const vinculacion = useMemo(
    () => ({
      slug: moduloSlug,
      configSlug: configSlug || null,
      tipoId: normalizarGobernanzaTipoId(tipoId) || null,
      tipoCodigo: tipoSeleccionado?.codigo ?? configSeleccionada?.tipoCodigo ?? null,
      tipoNombre: tipoSeleccionado?.nombre ?? configSeleccionada?.tipoNombre ?? null,
      rutaId: normalizarGobernanzaRutaId(rutaId) || null,
      rutaPath: rutaSeleccionada?.path?.trim() || formularioDetalle?.path?.trim() || null,
      rutaNombre: rutaSeleccionada?.name?.trim() || formularioDetalle?.name?.trim() || null,
      componente: componenteActivo || null,
      label: label.trim(),
      description: description.trim(),
      accionesFormulario: accionesElegidas.length,
      accionesMenu: accionesPayloadPreview.length,
      accionesPublicadas: accionesPublicadas.length,
      accionesRegistradasRuta: accionesCatalogDesdeConfig(configPorRuta).length,
    }),
    [
      moduloSlug,
      configSlug,
      tipoId,
      tipoSeleccionado,
      configSeleccionada,
      rutaId,
      rutaSeleccionada,
      formularioDetalle,
      componenteActivo,
      label,
      description,
      accionesElegidas.length,
      accionesPayloadPreview.length,
      accionesPublicadas.length,
      configPorRuta,
    ]
  );

  const guardarBloqueadoPor = useMemo(
    () => motivoGuardadoBloqueado({
      vinculacion,
      totalTipos: moduloTipos.length,
      tipoSectionFiltro,
      totalPublicables: accionesPublicables.length,
      totalElegidas: accionesElegidas.length,
      totalConPath: accionesPayloadPreview.length,
    }),
    [vinculacion, moduloTipos.length, tipoSectionFiltro, accionesPublicables.length, accionesElegidas.length, accionesPayloadPreview.length]
  );

  return {
    configsOpciones,
    titulosOpciones,
    descripcionesOpciones,
    accionesElegidas,
    accionesPayloadPreview,
    accionesMenuPreview,
    vinculacion,
    guardarBloqueadoPor,
    puedeGuardar: guardarBloqueadoPor === null,
  };
}
