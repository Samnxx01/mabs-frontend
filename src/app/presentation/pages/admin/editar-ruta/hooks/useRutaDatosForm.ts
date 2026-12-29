import { useMemo, useState } from 'react';
import { crearCambiosRutaForm, pathCalculado } from '@/app/services/rutaDatosFormService';
import type { Route, TipoNodoRuta, AccessTypeOption } from '@/app/services/routesService';
import { normalizeMongoId, resolveRouteApiId } from '@/app/utils/normalizeMongoId';
import { getAvailableComponents } from '@/app/router/componentRegistry';
import { cadenaRuta, esPadrePermitido, tipoDeRuta, type RutaForm } from '../editarRutaForm';

interface Opciones {
  form: RutaForm;
  onChange: (form: RutaForm) => void;
  rutas: Route[];
  tipos: TipoNodoRuta[];
  accesos: AccessTypeOption[];
  rutaId: string;
  pathAutomatico: boolean;
  /** Ruta guardada (solo al editar): la ruta sigue al nodo padre y se muestra el valor anterior. */
  original?: RutaForm | null;
  /** Estado de «Editar la ruta manualmente» controlado desde fuera (para conservarlo en el borrador). */
  pathManualExterno?: boolean;
  onPathManualChange?: (manual: boolean) => void;
}

/**
 * Derivaciones y cambios de los campos compartidos de una ruta: niveles de padres elegibles, path automático
 * y tipos de acceso seleccionados.
 * @returns Opciones y valores derivados, más `cambiar`/`conPath` para modificar el formulario.
 */
export function useRutaDatosForm({
  form, onChange, rutas, tipos, accesos, rutaId, pathAutomatico, original, pathManualExterno, onPathManualChange,
}: Opciones) {
  const [pathManualLocal, setPathManualLocal] = useState(false);
  const pathManual = pathManualExterno ?? pathManualLocal;
  const componentes = useMemo(() => [...new Set(getAvailableComponents())].sort(), []);
  const tipo = tipos.find((item) => normalizeMongoId(item) === form?.tipoNodoId);
  const ordenes = [...new Set(tipos.map((item) => item.order))].sort((a, b) => a - b);
  const anteriores = ordenes.filter((order) => tipo && order < tipo.order);
  // Una suite (raíz) no tiene padre de donde heredar el path: ahí se escribe a mano.
  const esRaiz = anteriores.length === 0;
  const puedeAutomatizar = (pathAutomatico || Boolean(original)) && !esRaiz;
  const automatico = puedeAutomatizar && !pathManual;
  /** Al volver al modo automático el path se recalcula de inmediato, sin esperar otro cambio. */
  const setPathManual = (manual: boolean): void => {
    setPathManualLocal(manual);
    onPathManualChange?.(manual);
    if (manual || !puedeAutomatizar) return;
    onChange({ ...form, path: pathCalculado(form, rutas, original) });
  };
  const cadena = form ? cadenaRuta(form.padreId, rutas) : [];
  const seleccionAccesos = accesos.filter((item) => form?.accessType.includes(normalizeMongoId(item)));
  const publico = seleccionAccesos.some((item) => item.accessType === 'PUBLIC');
  const privado = seleccionAccesos.some((item) => item.accessType === 'PRIVATE');
  // En modo automático el path se recalcula al cambiar el padre (suite → módulo → formulario); al crear, también con el nombre.
  const { conPath, cambiar } = crearCambiosRutaForm(form, rutas, automatico, publico, privado, onChange, original);

  /** Un selector por cada nivel superior; el de abajo depende del padre elegido arriba. */
  const niveles = anteriores.map((order, indice) => {
    const padreAnterior = indice > 0 ? cadena.find((item) => tipoDeRuta(item, tipos)?.order === anteriores[indice - 1]) : null;
    const elegido = cadena.find((item) => tipoDeRuta(item, tipos)?.order === order);
    const opciones = rutas.filter((item) => tipoDeRuta(item, tipos)?.order === order && esPadrePermitido(item, rutaId, rutas)
      && (indice === 0 || (padreAnterior && normalizeMongoId(item.padreId) === resolveRouteApiId(padreAnterior))));
    const nombreNivel = tipos.find((item) => item.order === order)?.nombre;
    return { order, elegido, opciones, nombreNivel, bloqueadoPorPadre: indice > 0 && !padreAnterior };
  });

  // Sin nodo padre no hay de dónde armar el path: se indica cuál falta elegir.
  const nivelPendiente = automatico && !form.padreId ? niveles[0]?.nombreNivel || 'el nodo padre' : '';

  const pathAnterior = original && original.path !== form.path ? original.path : '';

  return {
    puedeAutomatizar, pathAnterior, nivelPendiente, pathManual, setPathManual, componentes, anteriores, automatico, niveles,
    seleccionAccesos, publico, privado, conPath, cambiar,
    tiposDisponibles: tipos
      .filter((item) => item.estado || normalizeMongoId(item) === form.tipoNodoId)
      .sort((a, b) => a.order - b.order),
    rutasHeredables: rutas.filter((item) => resolveRouteApiId(item) !== rutaId),
    accesosVisibles: accesos.filter((item) => item.estadoAcces !== false || form.accessType.includes(normalizeMongoId(item))),
  };
}
