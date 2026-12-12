// Resuelve la vista registrada de crear/editar ruta y sincroniza sus APIs antes de mostrar el formulario.
import { useEffect, useState } from 'react';
import { prepararAccionRuta } from '@/app/services/prepararAccionRutaService';
import { registeredComponentRoute } from '@/app/router/registeredComponentRoute';
import type { Route } from '@/app/services/routesService';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

/**
 * @param rutas Rutas parametrizadas disponibles.
 * @param componente Formulario independiente que se va a montar.
 * @returns La vista resuelta, el estado de la preparación y la acción de reintento.
 */
export function usePrepararAccionRuta(rutas: Route[], componente: 'CrearRuta' | 'EditarRuta') {
  const activas = rutas.filter((item) => item.estadoRuta !== false);
  const tieneFormularioCrear = activas.some((item) => item.component.replace(/\.(tsx?|jsx?)$/i, '') === 'CrearRuta');
  // Hasta registrar CrearRuta por separado, crear conserva la política privada existente.
  const vista = registeredComponentRoute(activas, componente)
    || (componente === 'CrearRuta' && !tieneFormularioCrear ? registeredComponentRoute(activas, 'GestionRutas') : undefined);
  const [estado, setEstado] = useState<'preparando' | 'listo' | 'error'>('preparando');
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  // Cada preparación (o su ausencia de vista) reinicia el estado durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([vista, componente, revision], () => {
    setEstado('preparando'); setError('');
    if (!vista) {
      setError(`No hay una ruta única parametrizada con el componente ${componente}. Regístrala con sus permisos para poder sincronizar sus APIs.`);
      setEstado('error');
    }
  }, { incluirMontaje: true });
  useEffect(() => {
    let activo = true;
    if (!vista) return;
    const preparar = async () => {
      await prepararAccionRuta(vista, componente);
      if (activo) setEstado('listo');
    };
    void preparar().catch((err) => { if (activo) { setError((err as Error).message); setEstado('error'); } });
    return () => { activo = false; };
  }, [vista, componente, revision]);

  /** Repite la preparación tras un error. */
  const reintentar = () => setRevision((value) => value + 1);

  return { vista, estado, error, reintentar };
}
