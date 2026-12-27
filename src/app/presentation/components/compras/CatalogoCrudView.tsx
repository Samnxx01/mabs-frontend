/**
 * Vista genérica de un catálogo (tabla + formulario) para estados, transiciones, motivos, tipos, reglas, políticas y
 * conceptos de nota (§3, §9.3 y §12.3 pantallas 3 y 4). Dirigida por descriptores (`columnas`, `campos`): no conoce
 * ningún catálogo concreto ni regla de negocio. El borrador del formulario es estado de presentación.
 * La tabla es `admin/DataTable` (sin footer), alimentada por las columnas descriptoras.
 * EN: Descriptor-driven catalog CRUD view.
 */
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { DataTable } from '@/app/presentation/components/admin/DataTable';
import type { CampoCatalogo, FilaCatalogo } from '@/app/services/compras/catalogosDevolucionService';
import { normalizarNiveles, type NivelAprobacion } from '@/app/utils/compras/nivelesAprobacion';
import { BannerError, CampoCheck, CampoInput, CampoSelect, SkeletonFilas, Campo } from './CompraUi';
import { NivelesAprobacionEditor } from './NivelesAprobacionEditor';

interface Props {
  titulo: string;
  descripcion: string;
  columnas: Array<{ campo: string; etiqueta: string; tipo?: 'booleano' | 'texto' }>;
  campos: CampoCatalogo[];
  filas: FilaCatalogo[];
  /** Opciones para campos `selectEstado` (estados del flujo). */
  opcionesEstado?: Array<{ valor: string; etiqueta: string }>;
  /** Opciones para campos `selectProveedor` y `selectTipoProveedor`. */
  opcionesProveedor?: Array<{ valor: string; etiqueta: string }>;
  opcionesTipoProveedor?: Array<{ valor: string; etiqueta: string }>;
  /** Roles para campos `nivelesAprobacion` (con su estado de carga). */
  opcionesRol?: Array<{ valor: string; etiqueta: string }>;
  cargandoRoles?: boolean;
  errorRoles?: string | null;
  cargando: boolean;
  guardando: boolean;
  error?: string | null;
  onGuardar: (id: string | null, valores: Record<string, unknown>) => Promise<boolean>;
  onAlternarActivo: (fila: FilaCatalogo) => void;
  onReintentar?: () => void;
  /** Carga los valores predeterminados (semilla idempotente). Si se omite no se muestra el botón. */
  onCargarPredeterminados?: () => void;
  cargandoPredeterminados?: boolean;
  mensajePredeterminados?: string;
}

/** Valor inicial de un campo a partir de la fila (o vacío al crear). */
const valorInicial = (c: CampoCatalogo, datos: Record<string, unknown>): unknown => {
  const v = datos[c.nombre];
  if (c.tipo === 'booleano') return Boolean(v);
  if (c.tipo === 'lista') return JSON.stringify(v ?? [], null, 1);
  if (c.tipo === 'nivelesAprobacion') return normalizarNiveles(v);
  if (c.tipo === 'selectEstado' || c.tipo === 'selectProveedor' || c.tipo === 'selectTipoProveedor') {
    // La referencia puede venir poblada (objeto con `iud`/`_id`) o como id plano.
    const ref = typeof v === 'object' && v !== null ? (v as { iud?: unknown; _id?: unknown }) : null;
    return String(ref?.iud ?? ref?._id ?? v ?? '');
  }
  return v ?? '';
};

type Roles = Pick<Props, 'opcionesRol' | 'cargandoRoles' | 'errorRoles'>;

function Formulario({ campos, fila, opcionesEstado, opcionesProveedor, opcionesTipoProveedor, roles, guardando, onGuardar, onCancelar }: { campos: CampoCatalogo[]; fila: FilaCatalogo | null; opcionesEstado: Array<{ valor: string; etiqueta: string }>; opcionesProveedor: Array<{ valor: string; etiqueta: string }>; opcionesTipoProveedor: Array<{ valor: string; etiqueta: string }>; roles: Roles; guardando: boolean; onGuardar: Props['onGuardar']; onCancelar: () => void }): React.ReactElement {
  const [valores, setValores] = useState<Record<string, unknown>>(() => Object.fromEntries(campos.map((c) => [c.nombre, valorInicial(c, fila?.datos ?? {})])));
  const poner = (nombre: string, v: unknown): void => setValores((x) => ({ ...x, [nombre]: v }));
  return (
    <div className="space-y-3 rounded-md border border-border p-4">
      <div className="grid gap-3 md:grid-cols-2">
        {campos.map((c) => {
          const v = valores[c.nombre];
          if (c.tipo === 'booleano') return <CampoCheck key={c.nombre} etiqueta={c.etiqueta} valor={Boolean(v)} onCambio={(b) => poner(c.nombre, b)} />;
          if (c.tipo === 'selectEstado') return <CampoSelect key={c.nombre} etiqueta={c.etiqueta} valor={String(v ?? '')} opciones={opcionesEstado} onCambio={(s) => poner(c.nombre, s)} />;
          if (c.tipo === 'selectProveedor') return <CampoSelect key={c.nombre} etiqueta={c.etiqueta} valor={String(v ?? '')} opciones={opcionesProveedor} onCambio={(s) => poner(c.nombre, s)} />;
          if (c.tipo === 'selectTipoProveedor') return <CampoSelect key={c.nombre} etiqueta={c.etiqueta} valor={String(v ?? '')} opciones={opcionesTipoProveedor} onCambio={(s) => poner(c.nombre, s)} />;
          if (c.opciones) return <CampoSelect key={c.nombre} etiqueta={c.etiqueta} valor={String(v ?? '')} opciones={c.opciones} onCambio={(s) => poner(c.nombre, s)} />;
          if (c.tipo === 'nivelesAprobacion') return <NivelesAprobacionEditor key={c.nombre} niveles={(v as NivelAprobacion[]) ?? []} roles={roles.opcionesRol ?? []} cargandoRoles={roles.cargandoRoles} errorRoles={roles.errorRoles} onCambio={(n) => poner(c.nombre, n)} />;
          if (c.tipo === 'lista') return <Campo key={c.nombre} etiqueta={c.etiqueta} ayuda={c.ayuda}><Textarea rows={4} value={String(v ?? '')} onChange={(e) => poner(c.nombre, e.target.value)} /></Campo>;
          return <CampoInput key={c.nombre} etiqueta={`${c.etiqueta}${c.requerido ? ' *' : ''}`} ayuda={c.ayuda} tipo={c.tipo === 'numero' ? 'number' : 'text'} valor={String(v ?? '')} onCambio={(s) => poner(c.nombre, s)} />;
        })}
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancelar} disabled={guardando}>Cancelar</Button>
        <Button disabled={guardando} onClick={() => { void onGuardar(fila?.id ?? null, valores).then((ok) => { if (ok) onCancelar(); }); }}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
      </div>
    </div>
  );
}

export function CatalogoCrudView(p: Props): React.ReactElement {
  // `editando`: undefined = cerrado, null = creando, fila = editando.
  const [editando, setEditando] = useState<FilaCatalogo | null | undefined>(undefined);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="text-lg font-semibold">{p.titulo}</h2><p className="text-sm text-muted-foreground">{p.descripcion}</p></div>
        <span className="flex gap-2">
          {p.onCargarPredeterminados ? (
            <Button variant="outline" onClick={p.onCargarPredeterminados} disabled={p.cargandoPredeterminados}>
              {p.cargandoPredeterminados ? 'Cargando…' : 'Cargar predeterminados'}
            </Button>
          ) : null}
          <Button onClick={() => setEditando(null)} disabled={editando !== undefined}>Nuevo</Button>
        </span>
      </div>
      <BannerError mensaje={p.error} onReintentar={p.onReintentar} />
      {p.mensajePredeterminados ? <p className="rounded-md border border-border bg-muted/40 p-3 text-sm" role="status">{p.mensajePredeterminados}</p> : null}
      {!p.cargando && p.filas.length === 0 && p.onCargarPredeterminados && !p.mensajePredeterminados ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-dashed border-border p-4 text-sm">
          <span>Este catálogo está vacío. Cargue los valores predeterminados de devoluciones y notas crédito/débito; no modifica lo que ya exista.</span>
          <Button onClick={p.onCargarPredeterminados} disabled={p.cargandoPredeterminados}>{p.cargandoPredeterminados ? 'Cargando…' : 'Cargar valores predeterminados'}</Button>
        </div>
      ) : null}
      {editando !== undefined ? <Formulario key={editando?.id ?? 'nuevo'} campos={p.campos} fila={editando} opcionesEstado={p.opcionesEstado ?? []} opcionesProveedor={p.opcionesProveedor ?? []} opcionesTipoProveedor={p.opcionesTipoProveedor ?? []} roles={{ opcionesRol: p.opcionesRol, cargandoRoles: p.cargandoRoles, errorRoles: p.errorRoles }} guardando={p.guardando} onGuardar={p.onGuardar} onCancelar={() => setEditando(undefined)} /> : null}
      {p.cargando ? <SkeletonFilas /> : (
        <DataTable
          minWidth="0"
          minHeight="0"
          hideFooter
          columns={[
            ...p.columnas.map((c) => ({
              field: c.campo,
              headerName: c.etiqueta,
              render: (f: FilaCatalogo) => (c.tipo === 'booleano' ? (f.datos[c.campo] ? 'Sí' : 'No') : String(f.datos[c.campo] ?? '—')),
            })),
            {
              field: '__acciones',
              headerName: '',
              align: 'right' as const,
              render: (f: FilaCatalogo) => (
                <span className="space-x-2">
                  <Button size="sm" variant="outline" onClick={() => setEditando(f)}>Editar</Button>
                  <Button size="sm" variant="secondary" onClick={() => p.onAlternarActivo(f)}>{f.activo ? 'Desactivar' : 'Activar'}</Button>
                </span>
              ),
            },
          ]}
          data={p.filas}
          emptyMessage="Sin registros."
          getRowClassName={(f) => ((f as unknown as FilaCatalogo).activo ? '' : 'opacity-60')}
        />
      )}
    </div>
  );
}
