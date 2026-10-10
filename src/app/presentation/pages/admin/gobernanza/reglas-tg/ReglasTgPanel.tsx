import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useReglasTg, type ModoReglasTg } from './useReglasTg';
import { useAccionesVista } from './useAccionesVista';
import { AuditoriaFormPortal } from '../AuditoriaFormSlot';

/**
 * Formularios de reglas de TENANT GLOBAL (crear / actualizar / desactivar / eliminar).
 * Autónomo: no depende del motor de reglas SA / DIOS ni de su estado.
 */
const TEXTOS: Record<ModoReglasTg, { titulo: string; accion: string; ayuda: string }> = {
  crear: {
    titulo: 'Crear regla de tenant global',
    accion: 'Crear regla',
    ayuda: 'Elige el tenant global y marca lo que su tenant padre (o la regla DIOS si no tiene padre) le permite.',
  },
  actualizar: {
    titulo: 'Actualizar regla de tenant global',
    accion: 'Guardar cambios',
    ayuda: 'La regla se valida contra el techo de su tenant padre, igual que al crearla.',
  },
  desactivar: {
    titulo: 'Desactivar regla de tenant global',
    accion: 'Desactivar regla',
    ayuda: 'La regla queda inactiva y el tenant global deja de recibir sus permisos.',
  },
  eliminar: {
    titulo: 'Eliminar regla de tenant global',
    accion: 'Eliminar regla',
    ayuda: 'Elimina la regla del tenant global de forma definitiva.',
  },
};

const claseSelect =
  'mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground disabled:opacity-60';

export function ReglasTgPanel({ modo }: { modo: ModoReglasTg }): React.ReactElement {
  const t = useReglasTg(modo);
  const permisos = useAccionesVista(modo);
  const soloLectura = permisos.soloLectura;
  const textos = TEXTOS[modo];
  const [busqueda, setBusqueda] = useState('');

  const vistasVisibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const todas = t.catalogo?.vistas ?? [];
    if (!q) return todas;
    return todas.filter((v) => `${v.name} ${v.path}`.toLowerCase().includes(q));
  }, [t.catalogo, busqueda]);

  const listo = Boolean(t.tenantId) && (!t.necesitaRegla || Boolean(t.reglaId)) && !soloLectura && !permisos.cargando;
  const destructivo = modo === 'eliminar' || modo === 'desactivar';

  return (
    <section className="space-y-4" aria-label={textos.titulo}>
      <p className="text-xs text-muted-foreground">{textos.ayuda}</p>
      {soloLectura ? (
        <p role="status" className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-foreground">
          <span className="font-semibold">Solo lectura: </span>
          tu usuario no tiene la acción {permisos.requerido} heredada en esta vista
          {permisos.metodos?.size ? ` (solo: ${[...permisos.metodos].join(', ')})` : ''}. Puedes consultar la regla, pero no modificarla.
        </p>
      ) : null}

      <AuditoriaFormPortal
        spec={{ entidad: 'REGLA_TENANT_GLOBAL', entidadId: t.regla?.rid || undefined, titulo: 'Auditoría de la regla TG' }}
      />

      <div>
        <Label>Tenant global *</Label>
        <select
          className={claseSelect}
          value={t.tenantId}
          disabled={t.cargando && !t.tenants.length}
          onChange={(e) => t.setTenantId(e.target.value)}
        >
          <option value="">{t.cargando && !t.tenants.length ? 'Cargando tenants…' : 'Selecciona tenant global'}</option>
          {t.tenants.map((tg) => (
            <option key={tg.id} value={tg.id}>{tg.label}</option>
          ))}
        </select>
      </div>

      {t.necesitaRegla ? (
        <div>
          <Label>Regla del tenant global *</Label>
          <select
            className={claseSelect}
            value={t.reglaId}
            disabled={!t.tenantId}
            onChange={(e) => t.setReglaId(e.target.value)}
          >
            <option value="">
              {!t.tenantId
                ? 'Primero selecciona un tenant global'
                : t.reglas.length
                  ? 'Selecciona la regla'
                  : 'Este tenant global no tiene reglas'}
            </option>
            {t.reglas.map((r) => (
              <option key={r.xReglaId} value={r.xReglaId}>
                {`Regla ${r.rid.slice(0, 8)} · ${r.vistaIds.length} vista(s) · ${r.accionIds.length} acción(es)`}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {t.necesitaCatalogo && t.catalogo ? (
        <>
          <p className="text-[11px] text-muted-foreground">
            Techo: {t.catalogo.origenTecho} · {t.catalogo.vistas.length} vista(s) formulario/subformulario disponibles.
          </p>
          {t.precarga ? (
            <p className="text-[11px] text-muted-foreground">
              Se precargó lo ya parametrizado para este tenant: {t.precarga.vistas} vista(s), {t.precarga.acciones} acción(es)
              y {t.precarga.politicas} política(s). Ajusta los checks antes de crear.
            </p>
          ) : null}

          <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
            <fieldset className="rounded-md border border-border bg-background/60 p-3">
              <legend className="px-1 text-xs font-medium text-foreground">
                Vistas ({t.vistaIds.length}/{t.catalogo.vistas.length})
              </legend>
              <div className="mb-2 flex gap-2">
                <input
                  className="h-9 flex-1 rounded-md border border-input bg-background px-2 text-sm text-foreground"
                  placeholder="Buscar vista, ruta o componente"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                />
                <Button type="button" variant="outline" size="sm" disabled={soloLectura} onClick={() => t.setVistaIds(vistasVisibles.map((v) => v.id))}>
                  Todas
                </Button>
                <Button type="button" variant="outline" size="sm" disabled={soloLectura} onClick={() => t.setVistaIds([])}>
                  Limpiar
                </Button>
              </div>
              <ul className="max-h-72 space-y-1 overflow-y-auto pr-1">
                {vistasVisibles.map((v) => (
                  <li key={v.id}>
                    <label className="flex cursor-pointer items-start gap-2 text-sm text-foreground">
                      <input
                        type="checkbox"
                        className="mt-1 accent-[var(--accent)]"
                        checked={t.vistaIds.includes(v.id)}
                        disabled={soloLectura}
                        onChange={(e) => t.marcarVista(v.id, e.target.checked)}
                      />
                      <span>
                        {v.name || v.path}
                        <span className="block text-[11px] text-muted-foreground">{v.path}</span>
                      </span>
                    </label>
                  </li>
                ))}
                {!vistasVisibles.length ? (
                  <li className="text-xs text-muted-foreground">Sin vistas que coincidan.</li>
                ) : null}
              </ul>
            </fieldset>

            <fieldset className="rounded-md border border-border bg-background/60 p-3">
              <legend className="px-1 text-xs font-medium text-foreground">
                Acciones ({t.accionIds.length}/{t.catalogo.acciones.length})
              </legend>
              <ul className="space-y-1">
                {t.catalogo.acciones.map((a) => (
                  <li key={a.id}>
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                      <input
                        type="checkbox"
                        className="accent-[var(--accent)]"
                        checked={t.accionIds.includes(a.id)}
                        disabled={soloLectura}
                        onChange={(e) => t.marcarAccion(a.id, e.target.checked)}
                      />
                      {a.etiqueta || a.method || a.id}
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
          </div>

          {t.politicas.length ? (
            <fieldset className="rounded-md border border-border bg-background/60 p-3">
              <legend className="px-1 text-xs font-medium text-foreground">
                Políticas runtime (BYPASS / ALLOW / DENY)
              </legend>
              <ul className="grid gap-1 md:grid-cols-2">
                {t.politicas.map((p) => {
                  const id = String(p._id || p.iud || '');
                  return (
                    <li key={id || p.codigo}>
                      <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
                        <input
                          type="checkbox"
                          className="accent-[var(--accent)]"
                          checked={t.politicaIds.includes(id)}
                          disabled={soloLectura}
                          onChange={(e) => t.marcarPolitica(id, e.target.checked)}
                        />
                        <span>{p.codigo} · {p.dominio}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          ) : null}
        </>
      ) : null}

      {destructivo && t.regla ? (
        <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          Regla seleccionada: {t.regla.vistaIds.length} vista(s), {t.regla.accionIds.length} acción(es).
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button
          type="button"
          variant={destructivo ? 'destructive' : 'default'}
          disabled={!listo || t.guardando || t.cargando}
          onClick={() => void t.guardar()}
        >
          {t.guardando ? 'Procesando…' : textos.accion}
        </Button>
      </div>
    </section>
  );
}
