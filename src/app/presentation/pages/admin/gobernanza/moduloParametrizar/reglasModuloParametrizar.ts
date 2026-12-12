/**
 * Reglas sin estado del formulario «parametrizar módulo» de Gobernanza: cómo se lee una configuración,
 * qué ruta y componente le corresponden y qué falta para poder guardarla.
 */
import type {
  GobernanzaFormularioDetalleApi,
  GobernanzaModuloConfigApi,
  GobernanzaModuloTipoApi,
} from '../gobernanzaModuloApiTypes';
import type { fetchGobernanzaModuloMenu } from '../gobernanzaModuloService';
import { resolverConfigPorRuta } from '../gobernanzaModuloParametrizarOpciones';
import { accionesUpsertDesdeCatalogo, buildGobernanzaModuloUpsertPayload } from '../gobernanzaModuloSeedPayload';
import {
  normalizarGobernanzaEndpointId,
  normalizarGobernanzaMenuPath,
  normalizarGobernanzaRutaId,
  normalizarGobernanzaTipoId,
} from '../gobernanzaActionIds';
import { normalizarGobernanzaRefId } from '../gobernanzaEntityId';
import type { useGobernanzaModuloRutasOpciones } from '../useGobernanzaModuloRutasOpciones';

/** Ruta disponible para vincular el módulo. */
export type RutaModulo = ReturnType<typeof useGobernanzaModuloRutasOpciones>['rutas'][number];

/** Módulo persistido que devuelve el menú del módulo. */
type ModuloMenu = Awaited<ReturnType<typeof fetchGobernanzaModuloMenu>>['modulo'];

/** Acciones que la configuración ya publica: primero su catálogo y, si no tiene, sus endpoints. */
export function publicadasDesdeConfig(cfg: GobernanzaModuloConfigApi): Array<{ id: string; method: string }> {
  const fromCatalog = (cfg.accionesCatalog ?? []).map((a) => {
    const raw = String(a.accionRef || a.accionId || a.id || '').trim();
    return {
      id: normalizarGobernanzaRefId(raw) || normalizarGobernanzaEndpointId(raw),
      method: String(a.method || '').toUpperCase(),
    };
  });
  if (fromCatalog.some((a) => a.id)) return fromCatalog.filter((a) => a.id);
  return (cfg.endpointIds ?? []).map((id) => ({
    id: normalizarGobernanzaEndpointId(id),
    method: '',
  }));
}

/** Id de la ruta cuyo path coincide con el indicado (sin distinguir mayúsculas). */
export function rutaIdDesdePath(rutas: RutaModulo[], menuPath: string): string {
  const pathKey = normalizarGobernanzaMenuPath(menuPath).toLowerCase();
  if (!pathKey) return '';
  const match = rutas.find(
    (r) => normalizarGobernanzaMenuPath(r.path).toLowerCase() === pathKey
  );
  return match?.id ?? '';
}

/** Id de la ruta de una configuración: el guardado, el de su componente o el de su path. */
export function rutaIdDesdeConfig(rutas: RutaModulo[], cfg: GobernanzaModuloConfigApi): string {
  const directo = normalizarGobernanzaRutaId(cfg.rutaId || cfg.formularioId);
  if (directo) return directo;
  const component = String(cfg.formularioComponent || cfg.tipoFormularioComponent || '').trim();
  if (component) {
    const byComponent = rutas.find(
      (r) => String(r.component || '').trim() === component
    );
    if (byComponent?.id) return byComponent.id;
  }
  const menuPath = String(cfg.menuPath || cfg.frontPath || cfg.rutaPath || '').trim();
  if (!menuPath) return '';
  const match = rutas.find(
    (r) => normalizarGobernanzaMenuPath(r.path).toLowerCase() === normalizarGobernanzaMenuPath(menuPath).toLowerCase()
  );
  return match?.id ?? '';
}

/**
 * Configuración que se carga al abrir el modal. Con path actual solo cuenta la que coincide con él;
 * sin path se recurre al módulo persistido, al slug, a la sección y a la primera disponible.
 */
export function elegirConfigPrincipal(
  configs: GobernanzaModuloConfigApi[],
  modulo: ModuloMenu | undefined,
  menuPathInicialNorm: string,
  moduloSlug: string
): GobernanzaModuloConfigApi | null {
  const cfgDesdePath = menuPathInicialNorm
    ? resolverConfigPorRuta(configs, null, menuPathInicialNorm)
    : null;
  if (menuPathInicialNorm) return cfgDesdePath;
  return (
    cfgDesdePath ??
    resolverConfigPorRuta(
      configs,
      modulo?.rutaId ||
        modulo?.formularioId,
      modulo?.menuPath || modulo?.frontPath
    ) ??
    configs.find((c) => c.slug === modulo?.slug) ??
    configs.find((c) => String(c.section || '').toLowerCase() === moduloSlug.toLowerCase()) ??
    configs[0] ??
    null
  );
}

/** Componente React del formulario según la ruta, su detalle, la configuración y el tipo, en ese orden. */
export function componenteDelFormulario(
  ruta: RutaModulo | null,
  detalle: GobernanzaFormularioDetalleApi | null,
  config: GobernanzaModuloConfigApi | null,
  tipo: GobernanzaModuloTipoApi | null
): string {
  const candidatos = [
    ruta?.component,
    detalle?.component,
    config?.formularioComponent,
    config?.tipoFormularioComponent,
    tipo?.formularioComponent,
  ];
  for (const candidato of candidatos) {
    const componente = candidato?.trim();
    if (componente) return componente;
  }
  return '';
}

type EstadoGuardado = {
  vinculacion: { label: string; tipoId: string | null; rutaId: string | null; rutaPath: string | null; componente: string | null };
  totalTipos: number;
  tipoSectionFiltro: string;
  totalPublicables: number;
  totalElegidas: number;
  totalConPath: number;
};

/** Primer motivo que impide guardar, o `null` cuando el formulario está completo. */
export function motivoGuardadoBloqueado({ vinculacion, totalTipos, tipoSectionFiltro, totalPublicables, totalElegidas, totalConPath }: EstadoGuardado): string | null {
  if (!vinculacion.label.trim()) return 'Ingresa el nombre del módulo.';
  if (totalTipos === 0) {
    return `No hay tipos en gobernanzaModuloTipos para section «${tipoSectionFiltro}». Crea uno con el botón +.`;
  }
  if (!vinculacion.tipoId) return 'Selecciona el tipo en gobernanzaModuloTipos (arriba).';
  if (!vinculacion.rutaId || !vinculacion.rutaPath) {
    return 'Selecciona una ruta en rutaseguridads (arriba).';
  }
  if (!vinculacion.componente) {
    return 'El tipo o la ruta debe tener componente React asignado.';
  }
  if (totalPublicables === 0) {
    return 'No hay acciones activas en la colección acciones. Revise Seguridad → Rutas → acciones.';
  }
  if (totalElegidas === 0) return 'Marca al menos una operación habilitada.';
  if (totalConPath === 0) {
    return 'Las operaciones marcadas no tienen path API. Asigna acciones en Seguridad → Rutas o registra el consumo en apiConsumoFrontend.';
  }
  return null;
}

/** Datos del formulario necesarios para validar y armar el guardado. */
export type DatosGuardadoModulo = {
  moduloSlug: string;
  sectionKey: string;
  label: string;
  description: string;
  rutaId: string;
  tipoId: string;
  tipoSectionFiltro: string;
  configSlug: string;
  rutaSeleccionada: RutaModulo | null;
  formularioDetalle: GobernanzaFormularioDetalleApi | null;
  formularioError: string | null;
  tipoSeleccionado: GobernanzaModuloTipoApi | null;
  configSeleccionada: GobernanzaModuloConfigApi | null;
  accionesElegidas: Array<{ accionId: string }>;
  accionesPublicables: Parameters<typeof accionesUpsertDesdeCatalogo>[0];
  moduloConfigs: GobernanzaModuloConfigApi[];
};

/** Valida el formulario y arma el cuerpo del guardado; devuelve el mensaje de error cuando no procede. */
export function prepararGuardadoModulo(datos: DatosGuardadoModulo) {
  const {
    moduloSlug, sectionKey, label, description, rutaId, tipoId, tipoSectionFiltro, configSlug, rutaSeleccionada,
    formularioDetalle, formularioError, tipoSeleccionado, configSeleccionada, accionesElegidas, accionesPublicables, moduloConfigs,
  } = datos;
  const nombre = label.trim();
  const rid = normalizarGobernanzaRutaId(rutaId);
  const path = rutaSeleccionada?.path?.trim() ?? formularioDetalle?.path?.trim() ?? '';
  if (!nombre) return { error: 'Ingresa el nombre del módulo.' };
  if (!tipoId) return { error: 'Selecciona el tipo en gobernanzaModuloTipos.' };
  if (
    tipoSeleccionado
    && String(tipoSeleccionado.section || '').toLowerCase() !== String(tipoSectionFiltro).toLowerCase()
  ) {
    return { error: `El tipo debe pertenecer a la section «${tipoSectionFiltro}».` };
  }
  if (!rid) return { error: 'Selecciona una ruta de rutaseguridads (se guarda el id de la ruta).' };
  if (!path) return { error: 'La ruta seleccionada no tiene path en rutaseguridads.' };
  const component =
    rutaSeleccionada?.component?.trim() ||
    formularioDetalle?.component?.trim() ||
    tipoSeleccionado?.formularioComponent?.trim() ||
    configSeleccionada?.formularioComponent?.trim() ||
    '';
  if (!component) return { error: formularioError || 'El tipo o formulario debe tener componente React asignado.' };
  if (!accionesElegidas.length) return { error: 'Selecciona al menos una operación habilitada.' };

  const accionesPayload = accionesUpsertDesdeCatalogo(
    accionesPublicables,
    accionesElegidas.map((a) => a.accionId),
    moduloConfigs
  );
  if (!accionesPayload.length) {
    return { error: 'Las operaciones seleccionadas no tienen path API. Verifica acciones en Seguridad → Rutas o apiConsumoFrontend.' };
  }

  const body = buildGobernanzaModuloUpsertPayload(
    moduloSlug,
    {
      rutaId: rid,
      rutaPath: path,
      formularioComponent: component,
      tipoId: normalizarGobernanzaTipoId(tipoId),
      tipoSection:
        String(tipoSeleccionado?.section || tipoSectionFiltro || '').trim() || null,
    },
    {
      nombre,
      description: description.trim(),
      menuPath: path,
      section: String(tipoSeleccionado?.section || tipoSectionFiltro || sectionKey)
        .trim()
        .toLowerCase(),
      acciones: accionesPayload,
      ...(configSlug?.trim() ? { cardSlug: configSlug.trim() } : {}),
    }
  );
  if (!body) return { error: 'No se pudo armar el payload.' };
  return { nombre, body };
}
