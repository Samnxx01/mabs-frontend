/**
 * Reglas puras de gobernanza que dependen del rol DIOS, sacadas de los componentes (§ Componentes sin lógica).
 * Se movieron tal cual: las dos definiciones de «DIOS raíz» difieren y no deben unificarse sin decidirlo.
 */
import { comoLista, leerProp } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';
import { esRolDiosRecortado } from '@/app/utils/esDios';
import {
  idsPermisoRefsCoinciden,
  resolverNvlGeneracionMeta,
  type GenericSelectOption,
} from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';

type FilaJerarquiaSa = { tenantSuperAdminId?: unknown; codigoPadre?: unknown };

/**
 * DIOS raíz si ALGUNA fila de la jerarquía de su SA no tiene código padre (vacío o solo espacios cuenta como
 * «sin padre»). Lo usan el techo de políticas y el de recursos de las reglas.
 */
export const esActorDiosRaizPorAlgunaFila = (
  rolActor: unknown,
  jerarquiaSa: FilaJerarquiaSa[],
  saIdActor: string,
): boolean =>
  esRolDiosRecortado(rolActor)
  && jerarquiaSa.some((fila) =>
    String(fila?.tenantSuperAdminId || '').trim() === saIdActor && !String(fila?.codigoPadre || '').trim());

/**
 * DIOS raíz según la fila del actor ya localizada: `codigoPadre` debe ser `null` o `undefined`
 * (una cadena vacía no cuenta). Lo usan los selectores de nivel y de rol.
 */
export const esActorDiosRaizPorPrimeraFila = (
  rolActor: unknown,
  filaActor: { codigoPadre?: unknown } | null | undefined,
): boolean =>
  esRolDiosRecortado(rolActor) && Boolean(filaActor) && filaActor?.codigoPadre == null;

/** Quita el rol DIOS de las opciones cuando el nivel elegido lo bloquea. */
export const opcionesRolSegunBloqueoDios = <O extends { rol?: unknown }>(opciones: O[], bloqueaRolDios: boolean): O[] =>
  opciones.filter((opt) => !bloqueaRolDios || !esRolDiosRecortado(opt.rol));

/**
 * Niveles de generación que puede elegir el actor. El nivel 0 (acceso libre) solo lo ve DIOS. Si el filtro deja
 * la lista vacía se cae a los niveles no libres y, solo para DIOS sin ninguno, a la lista completa.
 */
export const filtrarNivelesPorScope = (
  opts: GenericSelectOption[],
  actor: {
    esDios: boolean;
    esTenantSuperAdmin: () => boolean;
    esTenantGlobal: boolean;
    esTenantCorporativo: boolean;
  },
): GenericSelectOption[] => {
  const filtered = opts.filter((opt) => {
    const { esLibre, esTenantCorporativo } = resolverNvlGeneracionMeta(opt);

    if (!actor.esDios && resolverNvlGeneracionMeta(opt).nvlNum === 0) return false;
    if (actor.esTenantSuperAdmin()) {
      return true;
    }
    if (actor.esTenantGlobal) return !esLibre;
    if (actor.esTenantCorporativo) return esTenantCorporativo;
    return !esLibre;
  });
  if (filtered.length > 0) return filtered;
  const sinLibre = opts.filter((opt) => !resolverNvlGeneracionMeta(opt).esLibre);
  if (!actor.esDios) return sinLibre;
  return sinLibre.length > 0 ? sinLibre : opts;
};

/**
 * Políticas runtime que se listan al parametrizar una regla. Con regla techo y sin ser DIOS raíz se ven solo las
 * de esa regla; sin regla techo, o siendo DIOS raíz, el catálogo completo (`idsPoliticasRegla` = null).
 */
export const politicasSegunReglaTecho = <P>(
  reglaPoliticas: unknown,
  actorEsDiosRaiz: boolean,
  catalogo: P[],
  politicaRuntimeId: (politica: P) => string,
): { idsPoliticasRegla: string[] | null; politicasListadas: P[] } => {
  const idsPoliticasRegla: string[] | null = reglaPoliticas && !actorEsDiosRaiz
    ? comoLista(leerProp(reglaPoliticas, 'politicasRuntimeIds'))
        .map((item) => String(leerProp(item, 'iud') ?? leerProp(item, '_id') ?? item ?? '').trim())
        .filter(Boolean)
    : null;
  const politicasListadas = idsPoliticasRegla
    ? catalogo.filter((politica) => {
        const idPolitica = politicaRuntimeId(politica);
        return Boolean(idPolitica)
          && idsPoliticasRegla.some((idRegla) => idRegla === idPolitica || idsPermisoRefsCoinciden(idRegla, idPolitica));
      })
    : catalogo;
  return { idsPoliticasRegla, politicasListadas };
};
