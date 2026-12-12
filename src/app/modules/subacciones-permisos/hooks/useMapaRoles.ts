import { useEffect, useMemo, useState } from 'react';
import { obtenerMapaRoles } from '../api/subacciones.api';
import type { RolParametrizable } from '../types/subacciones.types';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
export function useMapaRoles(abierto: boolean) {
  const [roles, setRoles] = useState<RolParametrizable[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');
  // Al abrir se enciende la carga y se limpia el error durante el render (no en el efecto).
  useAjustarAlCambiar([abierto], () => {
    if (abierto) { setCargando(true); setError(''); }
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!abierto) return;
    let vigente = true;
    void obtenerMapaRoles().then(data => { if (vigente) setRoles(data); })
      .catch(e => { if (vigente) setError(e instanceof Error ? e.message : 'No se pudo cargar el mapa'); })
      .finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [abierto]);
  // Cambiaron bloqueos o acciones de algún rol: se actualiza el mapa abierto sin indicador de carga.
  useEventoRealtime(['subaccionesRol', 'accionesRol'], () => {
    if (!abierto) return;
    obtenerMapaRoles().then(setRoles).catch(() => { /* se conserva el mapa visible */ });
  });
  const filtrados = useMemo(() => roles.filter(r => JSON.stringify(r).toLowerCase().includes(busqueda.trim().toLowerCase())), [roles, busqueda]);
  const descargar = () => {
    const contenido = { fuentes: ['roles', 'rolesGlobales', 'rolesCorporativos'], total: roles.length, roles };
    const url = URL.createObjectURL(new Blob([JSON.stringify(contenido, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = 'mapa-roles.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return { roles, filtrados, cargando, error, busqueda, setBusqueda, descargar };
}
