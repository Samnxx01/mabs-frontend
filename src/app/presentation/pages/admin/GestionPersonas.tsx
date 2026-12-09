import Precarga from '@/app/presentation/components/common/Precarga';
import PedidosPagination from '@/app/presentation/pages/admin/components/PedidosPagination';
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Building2, ChevronDown, ChevronUp, HelpCircle, Loader2, RefreshCw, Search, Shield, User, Users } from 'lucide-react';
import { useGestionPersonas } from './hooks/useGestionPersonas';
import { TenantActor } from './hooks/gestionPersonasTipos';

// ─── Tipos ───────────────────────────────────────────────────────────────────

const scopeBadge = (actor: TenantActor | null) => {
  if (!actor) return null;
  if (actor.tenantSuperAdminId) return <Badge className="bg-info/10 text-info border-info/20">Proveedor de Software</Badge>;
  if (actor.tenantGlobalId && !actor.tenantCorporativoId) return <Badge className="bg-info/10 text-info border-info/20">Licencia Global</Badge>;
  if (actor.tenantCorporativoId) return <Badge className="bg-success/10 text-success border-success/20">Corporativo</Badge>;
  return null;
};

// ─── Componente principal ─────────────────────────────────────────────────────



// ─── Encabezado de sección colapsable (fuera de la pantalla para no volver a montarse) ───

interface SectionHeaderProps {
  id: string;
  icon: React.ReactNode;
  title: string;
  hint?: string;
  sectionOpen: Record<string, boolean>;
  onToggle: (id: string) => void;
}

const SectionHeader = ({ id, icon, title, hint, sectionOpen, onToggle }: SectionHeaderProps) => (
  <button
    type="button"
    className="flex w-full items-center justify-between gap-2 py-1 text-left"
    onClick={() => onToggle(id)}
  >
    <span className="flex items-center gap-2 font-semibold text-foreground">
      {icon}
      {title}
      {hint && (
        <span className="flex items-center gap-1 text-xs font-normal text-muted-foreground">
          <HelpCircle className="h-3 w-3" /> {hint}
        </span>
      )}
    </span>
    {sectionOpen[id] ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
  </button>
);

export default function GestionPersonas() {
  const {
    cargarPersonas,
    setField,
    toggleSection,
    resetForm,
    handleSubmit,
    personasFiltradas,
    paginacionPersonas,
    actor,
    catalogos,
    tenantGlobales,
    tenantCorps,
    loadingCorps,
    loadingCatalogos,
    form,
    submitting,
    sectionOpen,
    loadingPersonas,
    search,
    setSearch,
    tab,
    setTab,
  } = useGestionPersonas();



  // ─── JSX ────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-muted/40 p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-5">

        {/* Header */}
        <Card className="border-border">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-button p-2">
                  <Users className="h-6 w-6 text-button-foreground" />
                </div>
                <div>
                  <CardTitle className="text-2xl font-black text-foreground">Gestión de Personas</CardTitle>
                  <p className="text-sm text-muted-foreground">Registro y asignación al árbol multi-tenant</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {loadingCatalogos
                  ? <Badge variant="outline"><Precarga variante="linea" mensaje="Cargando" /></Badge>
                  : scopeBadge(actor)}
                {actor?.tenantSuperAdminId && <Badge variant="outline" className="text-xs">TSA: {actor.tenantSuperAdminId.slice(0, 8)}…</Badge>}
                {actor?.tenantGlobalId && <Badge variant="outline" className="text-xs">TG: {actor.tenantGlobalId.slice(0, 8)}…</Badge>}
                {actor?.tenantCorporativoId && <Badge variant="outline" className="text-xs">TC: {actor.tenantCorporativoId.slice(0, 8)}…</Badge>}
              </div>
            </div>

            {/* Info box multi-tenant */}
            <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-border bg-card p-3 text-xs sm:grid-cols-3">
              <div className="flex items-start gap-2">
                <div className="mt-0.5 rounded bg-info/10 p-1"><Shield className="h-3 w-3 text-info" /></div>
                <div>
                  <p className="font-semibold text-foreground">Proveedor (SuperAdmin)</p>
                  <p className="text-muted-foreground">Gestiona el software. Puede crear personas en cualquier árbol.</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <div className="mt-0.5 rounded bg-info/10 p-1"><Building2 className="h-3 w-3 text-info" /></div>
                <div>
                  <p className="font-semibold text-foreground">Licencia (TenantGlobal)</p>
                  <p className="text-muted-foreground">Dueño de la licencia. Crea personas en sus corporativos.</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <div className="mt-0.5 rounded bg-success/10 p-1"><User className="h-3 w-3 text-success" /></div>
                <div>
                  <p className="font-semibold text-foreground">Corporativo</p>
                  <p className="text-muted-foreground">Área o división. Sus empleados y clientes se gestionan aquí.</p>
                </div>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Tabs */}
        <div className="flex gap-2 rounded-xl border border-border bg-card p-1">
          <button
            type="button"
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${tab === 'formulario' ? 'bg-button text-button-foreground' : 'text-muted-foreground hover:bg-muted/40'}`}
            onClick={() => setTab('formulario')}
          >
            Nueva persona
          </button>
          <button
            type="button"
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition-colors ${tab === 'lista' ? 'bg-button text-button-foreground' : 'text-muted-foreground hover:bg-muted/40'}`}
            onClick={() => setTab('lista')}
          >
            Ver personas
          </button>
        </div>

        {/* ── FORMULARIO ─────────────────────────────────────────────────────── */}
        {tab === 'formulario' && (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">

            {/* Sección 1: Asignación Tenant (primero para contexto) */}
            <Card className="border-border">
              <CardContent className="pt-4">
                <SectionHeader sectionOpen={sectionOpen} onToggle={toggleSection}
                  id="tenant"
                  icon={<Building2 className="h-4 w-4 text-info" />}
                  title="Asignación Tenant"
                  hint="Define en qué árbol organizacional queda la persona"
                />
                {sectionOpen.tenant && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {/* TenantGlobal */}
                    <div className="space-y-1">
                      <Label className="flex items-center gap-1">
                        Licencia (TenantGlobal)
                        {actor?.tenantGlobalId && !actor.tenantSuperAdminId && <Badge className="ml-1 text-xs bg-info/10 text-info">Pre-asignado</Badge>}
                      </Label>
                      {actor?.tenantSuperAdminId ? (
                        <Select
                          value={form.tenantGlobal}
                          onValueChange={(v) => {
                            setField('tenantGlobal', v);
                            setField('tenantCorporativo', '');
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder={loadingCatalogos ? <Precarga variante="linea" mensaje="Cargando" /> : 'Selecciona licencia'} />
                          </SelectTrigger>
                          <SelectContent>
                            {tenantGlobales.map((t) => (
                              <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input
                          readOnly
                          value={actor?.tenantGlobalId ? `${actor.tenantGlobalId.slice(0, 8)}… (del JWT)` : 'Sin tenantGlobal en JWT'}
                          className="bg-muted/40 text-muted-foreground"
                        />
                      )}
                      <p className="text-xs text-muted-foreground">Contenedor de licencia al que pertenece la persona.</p>
                    </div>

                    {/* TenantCorporativo */}
                    <div className="space-y-1">
                      <Label className="flex items-center gap-1">
                        Corporativo / Área *
                        {actor?.tenantCorporativoId && <Badge className="ml-1 text-xs bg-success/10 text-success">Pre-asignado</Badge>}
                      </Label>
                      {actor?.tenantCorporativoId ? (
                        <Input
                          readOnly
                          value={`${actor.tenantCorporativoId.slice(0, 8)}… (del JWT)`}
                          className="bg-muted/40 text-muted-foreground"
                        />
                      ) : (
                        <Select
                          value={form.tenantCorporativo}
                          onValueChange={(v) => setField('tenantCorporativo', v)}
                          disabled={!form.tenantGlobal || loadingCorps}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder={
                              loadingCorps ? <Precarga variante="linea" mensaje="Cargando corporativos" />
                                : !form.tenantGlobal ? 'Selecciona licencia primero'
                                : tenantCorps.length ? 'Selecciona área/corporativo'
                                : 'Sin corporativos disponibles'
                            } />
                          </SelectTrigger>
                          <SelectContent>
                            {tenantCorps.map((c) => (
                              <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      <p className="text-xs text-muted-foreground">Área o división donde se crean empleados y clientes.</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Sección 2: Datos personales */}
            <Card className="border-border">
              <CardContent className="pt-4">
                <SectionHeader sectionOpen={sectionOpen} onToggle={toggleSection}
                  id="personal"
                  icon={<User className="h-4 w-4 text-muted-foreground" />}
                  title="Datos personales"
                />
                {sectionOpen.personal && (
                  <div className="mt-4 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label>Nombre *</Label>
                        <Input value={form.nombre} onChange={(e) => setField('nombre', e.target.value)} placeholder="Ej: Ana María" />
                      </div>
                      <div className="space-y-1">
                        <Label>Apellido *</Label>
                        <Input value={form.apellido} onChange={(e) => setField('apellido', e.target.value)} placeholder="Ej: García López" />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label>Tipo de documento *</Label>
                        <Select value={form.tipoDocumento} onValueChange={(v) => setField('tipoDocumento', v)}>
                          <SelectTrigger>
                            <SelectValue placeholder={loadingCatalogos ? <Precarga variante="linea" mensaje="Cargando" /> : 'Selecciona tipo'} />
                          </SelectTrigger>
                          <SelectContent>
                            {catalogos.tiposDocumento.map((d) => (
                              <SelectItem key={d.id} value={d.id}>{d.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label>Número de documento *</Label>
                        <Input value={form.numeroDocumento} onChange={(e) => setField('numeroDocumento', e.target.value)} placeholder="Ej: 1234567890" />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label>Género</Label>
                        <Select value={form.genero} onValueChange={(v) => setField('genero', v)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona género" />
                          </SelectTrigger>
                          <SelectContent>
                            {catalogos.generos.map((g) => (
                              <SelectItem key={g.id} value={g.id}>{g.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label>Fecha de nacimiento</Label>
                        <Input type="date" value={form.fechaNacimiento} onChange={(e) => setField('fechaNacimiento', e.target.value)} />
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Sección 3: Contacto */}
            <Card className="border-border">
              <CardContent className="pt-4">
                <SectionHeader sectionOpen={sectionOpen} onToggle={toggleSection}
                  id="contacto"
                  icon={<Users className="h-4 w-4 text-muted-foreground" />}
                  title="Contacto"
                />
                {sectionOpen.contacto && (
                  <div className="mt-4 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="space-y-1">
                        <Label>Prefijo</Label>
                        <Select value={form.prefijo} onValueChange={(v) => setField('prefijo', v)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Prefijo" />
                          </SelectTrigger>
                          <SelectContent>
                            {catalogos.prefijos.map((p) => (
                              <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <Label>Teléfono *</Label>
                        <Input value={form.telefono} onChange={(e) => setField('telefono', e.target.value)} placeholder="Ej: 3001234567" />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label>Correo electrónico *</Label>
                      <Input type="email" value={form.correo} onChange={(e) => setField('correo', e.target.value)} placeholder="persona@empresa.com" />
                      <p className="text-xs text-muted-foreground">Se enviará un correo de verificación a esta dirección.</p>
                    </div>

                    <div className="space-y-1">
                      <Label>Nacionalidad</Label>
                      <Select value={form.nacionalidad} onValueChange={(v) => setField('nacionalidad', v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona nacionalidad" />
                        </SelectTrigger>
                        <SelectContent>
                          {catalogos.nacionalidades.map((n) => (
                            <SelectItem key={n.id} value={n.id}>{n.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Sección 4: Acceso */}
            <Card className="border-border">
              <CardContent className="pt-4">
                <SectionHeader sectionOpen={sectionOpen} onToggle={toggleSection}
                  id="acceso"
                  icon={<Shield className="h-4 w-4 text-muted-foreground" />}
                  title="Credenciales de acceso"
                  hint="La persona deberá cambiar la contraseña en su primer ingreso"
                />
                {sectionOpen.acceso && (
                  <div className="mt-4 space-y-4">
                    <div className="space-y-1">
                      <Label>Contraseña temporal *</Label>
                      <Input
                        type="password"
                        value={form.password}
                        onChange={(e) => setField('password', e.target.value)}
                        placeholder="Mínimo 8 caracteres"
                      />
                      <p className="text-xs text-muted-foreground">Contraseña inicial. El sistema puede requerir cambio en el primer ingreso.</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Resumen de asignación */}
            {(form.tenantGlobal || actor?.tenantGlobalId) && (
              <div className="rounded-xl border border-success/20 bg-success/10 p-4 text-sm">
                <p className="mb-2 font-semibold text-success">Resumen de asignación</p>
                <div className="grid gap-1 text-xs text-success">
                  <p>• <strong>Licencia (TG):</strong> {form.tenantGlobal || actor?.tenantGlobalId || '—'}</p>
                  <p>• <strong>Corporativo (TC):</strong> {
                    actor?.tenantCorporativoId
                      ? actor.tenantCorporativoId
                      : tenantCorps.find(c => c.id === form.tenantCorporativo)?.label || form.tenantCorporativo || '—'
                  }</p>
                  <p>• <strong>Correo:</strong> {form.correo || '—'}</p>
                  <p>• <strong>Nombre:</strong> {[form.nombre, form.apellido].filter(Boolean).join(' ') || '—'}</p>
                </div>
              </div>
            )}

            <Separator />

            {/* Botones */}
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={submitting} className="min-w-[140px]">
                {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creando...</> : 'Crear persona'}
              </Button>
              <Button type="button" variant="outline" onClick={resetForm} disabled={submitting}>
                Limpiar
              </Button>
              <Button type="button" variant="ghost" onClick={() => { setTab('lista'); }} disabled={submitting}>
                Ver lista de personas
              </Button>
            </div>
          </form>
        )}

        {/* ── LISTA ──────────────────────────────────────────────────────────── */}
        {tab === 'lista' && (
          <Card className="border-border">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="text-lg">Personas registradas</CardTitle>
                <div className="flex gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Buscar por nombre, correo o ID..."
                      className="pl-8 w-64"
                    />
                  </div>
                  <Button variant="outline" size="sm" onClick={() => void cargarPersonas()} disabled={loadingPersonas}>
                    {loadingPersonas ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loadingPersonas ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : personasFiltradas.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground">
                  <Users className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
                  <p>{search ? 'Sin resultados para la búsqueda' : 'No hay personas registradas'}</p>
                </div>
              ) : (
                <div className="overflow-auto rounded-lg border border-border">
                  <table className="w-full min-w-[1200px] text-sm">
                    <thead className="bg-muted/40 text-xs font-semibold text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 text-left">Nombre</th>
                        <th className="px-4 py-3 text-left">Correo</th>
                        <th className="px-4 py-3 text-left">Documento</th>
                        <th className="px-4 py-3 text-left">Teléfono</th>
                        <th className="px-4 py-3 text-left">Dirección</th>
                        <th className="px-4 py-3 text-left">Ubicación</th>
                        <th className="px-4 py-3 text-left">Rol</th>
                        <th className="px-4 py-3 text-left">Registro</th>
                        <th className="px-4 py-3 text-left">Corporativo</th>
                        <th className="px-4 py-3 text-center">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {personasFiltradas.map((p) => (
                        <tr key={p._id} className="hover:bg-muted/40 transition-colors">
                          <td className="px-4 py-3 font-medium text-foreground">{p.columnas.nombre}</td>
                          <td className="px-4 py-3 text-muted-foreground">{p.correo}</td>
                          <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{p.columnas.documento}</td>
                          <td className="px-4 py-3 text-muted-foreground">{p.columnas.telefono}</td>
                          <td className="px-4 py-3 text-muted-foreground">{p.columnas.direccion}</td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{p.columnas.ubicacion}</td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{p.rol || '—'}</td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{p.columnas.registro}</td>
                          <td className="px-4 py-3 text-xs text-muted-foreground font-mono">
                            {p.tenantCorporativoId ? `${String(p.tenantCorporativoId).slice(0, 8)}…` : '—'}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Badge className={p.estado ? 'bg-success/10 text-success border-success/20' : 'bg-destructive/10 text-destructive border-destructive/20'}>
                              {p.estado ? 'Activo' : 'Inactivo'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <PedidosPagination {...paginacionPersonas} etiqueta="personas" />
            </CardContent>
          </Card>
        )}

      </div>
    </div>
  );

}
