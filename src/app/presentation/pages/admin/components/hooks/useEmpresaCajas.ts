/**
 * Selector de empresa de «Parametrización de cajas». El backend decide quién lo ve: solo el super usuario recibe la
 * lista; para los demás `disponible` es false y todo sigue con el tenant del JWT.
 * Al elegir, fija la cabecera antes de remontar el contenido (`clave`) para que las cargas usen la nueva empresa.
 * Al salir de la pantalla vuelve al tenant del JWT.
 * EN: Company picker state for cash settings (DIOS only, decided by the backend).
 */
import React from 'react';
import { fijarTenantObjetivoCajas, listarEmpresasCajas, type EmpresasCajas } from '@/app/services/cajasTenantObjetivo';

const SIN_EMPRESAS: EmpresasCajas = { disponible: false, tenantActual: '', tenants: [] };

export function useEmpresaCajas() {
  const [empresas, setEmpresas] = React.useState<EmpresasCajas>(SIN_EMPRESAS);
  const [seleccion, setSeleccion] = React.useState('');
  const [listo, setListo] = React.useState(false);

  React.useEffect(() => {
    let vigente = true;
    fijarTenantObjetivoCajas(null);
    listarEmpresasCajas()
      .then((r) => { if (vigente) { setEmpresas(r); setSeleccion(r.tenantActual); } })
      // Si la lista falla (p. ej. API sin vincular), la pantalla sigue con el tenant del JWT.
      .catch(() => { if (vigente) setEmpresas(SIN_EMPRESAS); })
      .finally(() => { if (vigente) setListo(true); });
    return () => { vigente = false; fijarTenantObjetivoCajas(null); };
  }, []);

  const elegir = (id: string) => {
    fijarTenantObjetivoCajas(id === empresas.tenantActual ? null : id);
    setSeleccion(id);
  };

  const opciones = empresas.tenants.map((t) => ({
    id: t.id,
    nombre: t.id === empresas.tenantActual ? `${t.nombre} (mi empresa)` : t.nombre,
  }));

  return { listo, disponible: empresas.disponible && opciones.length > 0, opciones, seleccion, elegir, clave: seleccion || 'jwt' };
}
