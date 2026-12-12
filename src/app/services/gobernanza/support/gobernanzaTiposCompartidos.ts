/**
 * Tipos compartidos de Gobernanza (reglas, herencias, catálogo, delta y actor).
 *
 * Los documentos que llegan de la API son de forma laxa: cada interfaz declara solo los campos que la
 * pantalla lee de verdad y conserva el resto como `unknown` (firma de índice), de modo que el acceso a
 * propiedades no declaradas obliga a estrechar con `leerProp`/`comoLista` en lugar de usar `any`.
 *
 * Se mantiene junto al resto de `services/gobernanza/` a propósito: las pruebas de arnés ejecutan de verdad
 * solo los módulos de esta carpeta. Este archivo solo contiene tipos (se borra al compilar), así que no añade
 * dependencias en tiempo de ejecución.
 */
import type { ObjetoAbierto } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';

/** Fila genérica devuelta por la API (cada valor debe estrecharse antes de usarse). */
export type FilaApi = ObjetoAbierto;

/** Referencia a una entidad: id en texto o documento poblado con algunos campos de presentación. */
export interface RefEntidadApi extends ObjetoAbierto {
    _id?: string;
    id?: string;
    iud?: string;
    label?: string;
    nombre?: string;
    name?: string;
}

/** Referencia que la API entrega como id, como documento poblado o ausente. */
export type RefApi = string | RefEntidadApi | null | undefined;

/** Regla de gobernanza tal como la entrega GET listar reglas (solo los campos que la pantalla lee). */
export interface ReglaGobernanza extends ObjetoAbierto {
    _id?: string;
    id?: string;
    iud?: string;
    rid?: string;
    reglaIdEncrypted?: string | null;
    nombre?: string;
    name?: string;
    titulo?: string;
    securityPlatform?: boolean;
    recurso?: unknown[];
    accionesUsu?: unknown[];
    contextoDefi?: unknown[];
    generacionTenatGlobales?: unknown[];
    generacionGlovallNvlRoles?: unknown[];
    usuariosAlcanceIds?: unknown[];
    permisos?: unknown[];
}

/** Catálogo de reglas indexado por id público y por id legado (la misma regla puede aparecer con ambos). */
export type CatalogoReglas = Record<string, ReglaGobernanza>;

/** Herencia (vistas y acciones asignadas) devuelta por GET herencias asociadas. */
export interface HerenciaGobernanza extends ObjetoAbierto {
    _id?: string;
    id?: string;
    iud?: string;
    fuenteHerencia?: string;
    fuente?: string;
    vistas?: unknown[];
    acciones?: unknown[];
    heredaGlobal?: RefApi;
    tenantGlobal?: RefApi;
    tenantCorporativo?: RefApi;
    tenantSuperTenant?: RefApi;
    tenantSuperAdmin?: RefApi;
    usuarioId?: RefApi;
    rolId?: RefApi;
    fechaAsignacion?: string;
    createdAt?: string;
}

/** Detalle de herencias de un usuario/tenant que muestra el diálogo «Detalle de herencias». */
export interface HerenciaDetalleUsuario extends ObjetoAbierto {
    usuario?: string;
    usuarioId?: string;
    totalHerencias?: number;
    total?: number;
    tenantGlobales?: unknown[];
    items?: HerenciaGobernanza[];
}

/** Herencias asociadas por endpoint: id de herencia → herencia (o regla sintética del catálogo). */
export type HerenciasAsociadasPorId = Record<string, HerenciaGobernanza>;

/** Respuesta del delta de una regla frente a su SA padre (`GET reglas/globales/delta`). */
export interface DeltaReglaGobernanza extends ObjetoAbierto {
    reglaActual?: {
        recurso?: unknown[];
        accionesUsu?: unknown[];
    } & ObjetoAbierto;
    contextoResuelto?: unknown[];
    vistasHeredadas?: unknown[];
    accionesHeredadas?: unknown[];
}

/** Resultado de validar/sincronizar herencias (`GET permisos/creacion/admin/tenant/global?sincronizar`). */
export type InfoSincronizacionHerencia = ObjetoAbierto | null;

/** Cambio de una vista detectado al sincronizar herencias de una regla. */
export interface CambioSincronizacionHerencia extends ObjetoAbierto {
    rutaId?: string;
    path?: string;
    nombre?: string;
    tipo?: string;
    resultado?: string;
    antes?: { asociada?: boolean } & ObjetoAbierto;
    despues?: { asociada?: boolean } & ObjetoAbierto;
}

/** Vista nueva disponible para parametrizar tras sincronizar. */
export interface NuevaParametrizableSync extends ObjetoAbierto {
    rutaId?: string;
    path?: string;
    nombre?: string;
    tipo?: string;
    resultado?: string;
}

/** Informe de la sincronización de reglas y herencia que muestra el diálogo de conciliación. */
export interface InformeSincronizacionHerencia {
    lineas: string[];
    cambios: CambioSincronizacionHerencia[];
    reglaSeleccionada?: {
        id: string;
        nombre: string;
        fuente: string;
        vistasAntes: number;
        accionesAntes: number;
        vistasDespues: number;
        accionesDespues: number;
    };
    nuevasParametrizables?: NuevaParametrizableSync[];
}

/** Diferencias de políticas y vistas que le faltan a un SA hijo respecto a su SA padre. */
export interface DiffPadreData {
    faltanEnHijo: {
        id: string;
        codigo: string | null;
        dominio: string | null;
        tipo: string | null;
        efecto: string | null;
        activo: boolean;
    }[];
    totalFaltantes: number;
    codigoPadre: string;
    faltanVistas: {
        id: string;
        name: string | null;
        path: string | null;
    }[];
    totalVistasHijoLeFaltan: number;
    /** Total de recursos del SA padre (solo lo informa el GET de diff). */
    totalRecursosPadre?: number;
}

/** Actor autenticado (JWT) que consulta Gobernanza. */
export interface ActorTenantGlobal {
    rol?: string;
    tenantGlobalId?: string | null;
    tenantSuperAdminId?: string | null;
    tenantCorporativoId?: string | null;
    /** Política efectiva del JWT para parametrizar herencia de reglas. */
    jwtTienePoliticaHerenciaRutas?: boolean;
    /** Alineado con listarSelects: counters con corporativo para este SA. */
    saJerarquiaTieneCorporativoEnCounters?: boolean;
    /** Un solo corporativo en tenantJerarquiaCounter para el SA → autollenar combo. */
    corporativoJerarquiaAutoId?: string | null;
    corporativoIdsJerarquia?: string[];
    /** tipo_tenant del SA en JWT cuando counters ya tienen corporativo. */
    tipoTenantAutoId?: string | null;
}

/** Fila de tenant global derivada de la jerarquía en el GET de selects. */
export interface FilaTenantGlobalJerarquia extends ObjetoAbierto {
    id?: string;
    label?: string;
    coporativoNombre?: string | null;
    tenantSuperAdminId?: string | null;
}

/** Datos del GET «selects» de creación de tenant global (solo lo que lee la carga inicial). */
export interface DatosSelectsGobernanza extends ObjetoAbierto {
    actor?: ({
        rol?: string;
        tenantGlobalId?: string | null;
        tenantSuperAdminId?: string | null;
        tenantCorporativoId?: string | null;
        jwtTienePoliticaHerenciaRutas?: boolean;
        saJerarquiaTieneCorporativoEnCounters?: boolean;
        corporativoJerarquiaAutoId?: string | null;
        corporativoIdsJerarquia?: unknown[];
        tipoTenantAutoId?: string | null;
    } & ObjetoAbierto) | null;
    tenantSuperAdminsDesdeJerarquiaCounters?: unknown[];
    jerarquiaSaCounters?: unknown[];
    tenantGlobalesDesdeJerarquiaCounters?: FilaTenantGlobalJerarquia[];
    tenantGlobalesRegistrados?: unknown[];
    acciones?: unknown[];
}

/** Nodo del árbol de rutas con los campos que leen los helpers de vistas. */
export interface NodoArbolRutas extends ObjetoAbierto {
    _id?: string;
    id?: string;
    iud?: string;
    name?: string;
    path?: string;
    tipoNodo?: string;
    tipoNodoId?: ({ codigo?: string; nombre?: string; order?: number } & ObjetoAbierto) | string | null;
    children?: unknown[];
}
