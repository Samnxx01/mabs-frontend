// Servicio HTTP de SectorIndustriaEmpresa.tsx (extraído del componente para centralizar las llamadas a la API).
// Cada función conserva la URL, el método y el cuerpo originales; el componente solo la invoca.
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `GET /api/configuracion/listar/sectores/sociedades` (cliente apiFetch).
 * Extraída de `SectorIndustriaEmpresa.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const getConfiguracionListarSectoresSociedades = () =>
    apiFetch('/api/configuracion/listar/sectores/sociedades', {
        method: 'GET'
      });

/**
 * Ejecuta `PUT /api/configuracion/parametrizacion/sector-industria-empresa/{sectorId}` (cliente apiFetch; envía cuerpo).
 * Extraída de `SectorIndustriaEmpresa.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param sectorId - Valor que se inserta en la ruta o en la query de la URL. (string)
 * @param payload - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const putConfiguracionParametrizacionSectorIndustriaEmpresa = (sectorId: string, payload: unknown) =>
    apiFetch(`/api/configuracion/parametrizacion/sector-industria-empresa/${sectorId}`, {
          method: 'PUT',
          body: payload,
        });

/**
 * Ejecuta `POST /api/configuracion/parametrizacion/sector-industria-empresa` (cliente apiFetch; envía cuerpo).
 * Extraída de `SectorIndustriaEmpresa.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param payload - Dato que forma parte del cuerpo/opciones de la petición. (unknown)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const postConfiguracionParametrizacionSectorIndustriaEmpresa = (payload: unknown) =>
    apiFetch('/api/configuracion/parametrizacion/sector-industria-empresa', {
          method: 'POST',
          body: payload,
        });

/**
 * Ejecuta `DELETE /api/configuracion/parametrizacion/sector-industria-empresa/{sectorId}` (cliente apiFetch).
 * Extraída de `SectorIndustriaEmpresa.tsx` para que el componente no haga llamadas HTTP; la URL, el método y el cuerpo se conservan tal cual estaban.
 *
 * @param sectorId - Valor que se inserta en la ruta o en la query de la URL. (string)
 *
 * @returns Promesa con la respuesta del servidor, la misma que antes recibía el componente.
 */
export const deleteConfiguracionParametrizacionSectorIndustriaEmpresa = (sectorId: string) =>
    apiFetch(`/api/configuracion/parametrizacion/sector-industria-empresa/${sectorId}`, {
        method: 'DELETE',
      });
