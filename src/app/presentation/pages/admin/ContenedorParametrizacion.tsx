import React, { useEffect } from 'react';
import { toast } from 'react-toastify';
import { contenedorService, listarDominios } from '@/app/services/contenedorParametrizacionService';
import { useContenedorParametrizacion } from './hooks/useContenedorParametrizacion';
import { ContenedorEncabezado } from './components/contenedor-parametrizacion/ContenedorEncabezado';
import { ContenedorSelectorTenantCard } from './components/contenedor-parametrizacion/ContenedorSelectorTenantCard';
import { ContenedorPerfilesCard } from './components/contenedor-parametrizacion/ContenedorPerfilesCard';
import { ContenedorTablaCard } from './components/contenedor-parametrizacion/ContenedorTablaCard';
import { ContenedorFormDialog } from './components/contenedor-parametrizacion/ContenedorFormDialog';
import { ContenedorConexionDbDialog } from './components/contenedor-parametrizacion/ContenedorConexionDbDialog';
import { ContenedorParametrizarDbDialog } from './components/contenedor-parametrizacion/ContenedorParametrizarDbDialog';

// ─── Helpers ─────────────────────────────────────────────────────────────────

export default function ContenedorParametrizacion(): React.ReactElement {
  const estado = useContenedorParametrizacion();
  const {
    setTenants,
    setTodosCorporativos,
    setContenedoresVisibles,
    setCargandoVisibles,
    setDominios,
    tenantId,
    setCargandoInicial,
  } = estado;

  // ── Carga inicial: tenants + dominios + contenedores visibles (para la tabla por perfil) ──
  useEffect(() => {
    setCargandoInicial(true);
    setCargandoVisibles(true);
    Promise.all([
      contenedorService.listarTenantsDisponibles(),
      listarDominios(),
      contenedorService.listarVisibles(),
    ])
      .then(([t, d, v]) => {
        if (t.ok) {
          const data = t.data ?? [];
          setTodosCorporativos(data);
          // Esta pantalla opera por tenantGlobal (contenedores/config BD se listan por
          // tenantGlobalId): una empresa que aún no tiene tenantGlobal vinculado llega con
          // iud:'' desde el backend (ese endpoint es compartido con otra pantalla que sí la
          // admite, usando corporativo.iud). Para el selector de arriba no sirve — y si hay
          // más de una, duplica la key '' en el <SelectItem>. La filtramos.
          setTenants(data.filter((tenant) => tenant.iud));
        }
        if (d.success) setDominios(d.data ?? []);
        if (v.ok) setContenedoresVisibles(v.data ?? []);
      })
      .catch(() => toast.error('Error cargando datos iniciales'))
      .finally(() => {
        setCargandoInicial(false);
        setCargandoVisibles(false);
      });
  }, []);


  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">

      {/* Encabezado */}
      <ContenedorEncabezado estado={estado} />

      {/* Selector de tenant */}
      <ContenedorSelectorTenantCard estado={estado} />

      {/* Perfiles corporativos → sus contenedores */}
      <ContenedorPerfilesCard estado={estado} />

      {/* Tabla de contenedores */}
      {tenantId && (
        <ContenedorTablaCard estado={estado} />
      )}

      {/* ── Dialog: Crear / Editar contenedor ── */}
      <ContenedorFormDialog estado={estado} />

      {/* ── Dialog: Conexión BD ── */}
      <ContenedorConexionDbDialog estado={estado} />

      {/* ── Dialog: Parametrizar Conexión BD ── */}
      <ContenedorParametrizarDbDialog estado={estado} />
    </div>
  );

}
