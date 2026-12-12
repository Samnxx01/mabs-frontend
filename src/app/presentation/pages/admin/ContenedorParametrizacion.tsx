import React from 'react';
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
  const { tenantId } = estado;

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
