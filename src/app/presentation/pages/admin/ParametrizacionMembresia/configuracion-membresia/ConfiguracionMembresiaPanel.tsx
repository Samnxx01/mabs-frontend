import Precarga from '@/app/presentation/components/common/Precarga';
import MembresiaRenovacionFields from '../MembresiaRenovacionFields';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Loader2, Plus, RefreshCw, Tag, AlertCircle, Pencil, Eye, CheckCircle2, XCircle, DollarSign, ListFilter, Trash2 } from 'lucide-react';
import { fmt, fmtFecha, FieldWrapper, WidgetHelpButton, SelectTipoPago, SelectTipoProducto, SelectMetodoPago } from '../ConfiguracionMembresiaPartes';
import { AYUDA_COMPRA_MEMBRESIA } from '../ayudaCompraMembresia';
import type { ConfiguracionMembresiaEstado } from '@/app/hooks/useConfiguracionMembresia';

type Props = Pick<ConfiguracionMembresiaEstado, 'actualizarBeneficioCrear' | 'loadingAccion' | 'errorMsg' | 'formCrear' | 'monedas' | 'loadingMonedas' | 'tiposProducto' | 'metodosPago' | 'referidoresAprobacion' | 'politicasAprobacion' | 'referidoresConMembresia' | 'loadingAprobacion' | 'loadingOpcionesPago' | 'setModalTipoPago' | 'vigencias' | 'setModalVigencia' | 'setDetalleVisibleId' | 'membresias' | 'loadingMembresias' | 'loadingReglasContables' | 'reglasContables' | 'cargarMembresias' | 'eliminarParametrizacion' | 'cambiarSincronizacion' | 'abrirEditar' | 'handleCrear' | 'handleCrearParametrizacion' | 'updateCrear'>;

/** Sección de configuración de membresías (ConfiguracionMembresiaPanel); solo pinta con el estado que le entrega `useConfiguracionMembresia`. */
export function ConfiguracionMembresiaPanel({ actualizarBeneficioCrear, loadingAccion, errorMsg, formCrear, monedas, loadingMonedas, tiposProducto, metodosPago, referidoresAprobacion, politicasAprobacion, referidoresConMembresia, loadingAprobacion, loadingOpcionesPago, setModalTipoPago, vigencias, setModalVigencia, setDetalleVisibleId, membresias, loadingMembresias, loadingReglasContables, reglasContables, cargarMembresias, eliminarParametrizacion, cambiarSincronizacion, abrirEditar, handleCrear, handleCrearParametrizacion, updateCrear }: Props) {
  return (
      <Card className="border border-border/50 shadow-sm">
          {/* Header */}
          <CardHeader className="pb-4 px-6 pt-5 border-b border-border/40">
              <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Tag className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                      <CardTitle className="text-sm font-semibold text-foreground">
                          Configuración de Membresías
                      </CardTitle>
                      <p className="text-xs text-muted-foreground mt-0.5">
                          Crear parametrizaciones y gestionar las existentes
                      </p>
                  </div>
              </div>
          </CardHeader>

          <CardContent className="px-6 py-5 space-y-6">
              {/* Error inline */}
              {errorMsg && (
                  <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg text-xs border bg-destructive/10 dark:bg-destructive/30 text-destructive dark:text-destructive border-destructive/20 dark:border-destructive">
                      <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span>{errorMsg}</span>
                  </div>
              )}

              {/* Sección 1: Comprar membresía */}
              <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                      <div>
                          <p className="text-xs font-semibold text-foreground">Comprar membresía</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                              Genera la membresía para un usuario usando el token de la sesión activa.
                          </p>
                      </div>
                      <WidgetHelpButton
                          title="¿Cómo comprar una membresía?"
                          description="Crea una membresía para el usuario invitado utilizando tu sesión activa."
                          steps={[
                              'Escribe el correo electrónico del usuario que recibirá la membresía.',
                              'Deja el referidor predeterminado o elige uno con membresía activa.',
                              'Si ya recibiste el dinero, marca «Pago en efectivo recibido».',
                              'Pulsa Comprar membresía o Aprobar membresía.',
                          ]}
                          secciones={AYUDA_COMPRA_MEMBRESIA}
                      />
                  </div>
                  <FieldWrapper label="Email del invitado" required>
                      <Input
                          type="email"
                          placeholder="usuario@correo.com"
                          value={formCrear.emailInvitado}
                          onChange={e => updateCrear('emailInvitado', e.target.value)}
                          className="h-9 text-sm"
                      />
                  </FieldWrapper>
                  <FieldWrapper label="Referidor (con membresía activa)">
                      <Select value={formCrear.referidorId || 'predeterminado'} onValueChange={v => updateCrear('referidorId', v === 'predeterminado' ? '' : v)} disabled={!!loadingAccion || loadingAprobacion}>
                          <SelectTrigger className="h-9 text-sm" aria-label="Referidor"><SelectValue /></SelectTrigger>
                          <SelectContent>
                              <SelectItem value="predeterminado">Predeterminado (USER_REFERIDOS_PADRE)</SelectItem>
                              {referidoresConMembresia.map(r => <SelectItem key={r.id} value={r.id}>{r.nombre ? `${r.nombre} · ${r.correo}` : r.correo}</SelectItem>)}
                          </SelectContent>
                      </Select>
                      {formCrear.referidorId && !formCrear.pagoEfectivoRecibido && <p role="alert" className="text-xs text-destructive">Para usar este referidor marca «Pago en efectivo recibido».</p>}
                  </FieldWrapper>
                  <div className="flex items-start gap-2 rounded-md border border-border/70 bg-muted/20 p-3">
                      <Checkbox
                          id="pago-efectivo-recibido"
                          checked={formCrear.pagoEfectivoRecibido}
                          onCheckedChange={checked => updateCrear('pagoEfectivoRecibido', checked === true)}
                          disabled={!!loadingAccion}
                      />
                      <div className="space-y-0.5">
                          <Label htmlFor="pago-efectivo-recibido" className="cursor-pointer text-xs font-semibold">
                              Pago en efectivo recibido
                          </Label>
                          <p className="text-xs text-muted-foreground">
                              Registra el pago como APPROVED, activa la membresía y genera su factura.
                          </p>
                      </div>
                  </div>
                  <div className="rounded-md border border-border/70 bg-muted/20 p-3 text-xs">
                          {formCrear.referidorId ? (
                              <p className="text-muted-foreground">La compra y su comisión quedarán a nombre del referidor seleccionado.</p>
                          ) : loadingAprobacion ? (
                              <span className="flex items-center gap-2 text-muted-foreground"><Precarga variante="linea" mensaje="Validando USER_REFERIDOS_PADRE y su política activa" /></span>
                          ) : referidoresAprobacion.length === 1 && politicasAprobacion.length === 1 ? (
                              <div className="space-y-1">
                                  <p className="font-semibold text-foreground">Referidor predeterminado: {referidoresAprobacion[0].nombre}</p>
                                  <p className="text-muted-foreground">Política activa: {politicasAprobacion[0].codigo} · {politicasAprobacion[0].efecto} ({politicasAprobacion[0].decision})</p>
                                  <p className="text-muted-foreground">Estos valores se resuelven en el backend y no se envían en el payload.</p>
                              </div>
                          ) : (
                              <p className="text-destructive">USER_REFERIDOS_PADRE no tiene una política activa válida para Pipeline A / REFERIDOS.</p>
                          )}
                  </div>
                  <GovernedButton actionId={formCrear.pagoEfectivoRecibido ? 'membership.cash.approve' : 'membership.purchase'}
                      size="sm" variant="outline"
                      onClick={handleCrear}
                      disabled={!!loadingAccion || loadingAprobacion || (formCrear.referidorId ? !formCrear.pagoEfectivoRecibido : referidoresAprobacion.length !== 1 || politicasAprobacion.length !== 1)}
                      className="gap-2"
                  >
                      {loadingAccion === 'crear'
                          ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          : <Plus className="w-3.5 h-3.5" />
                      }
                      {formCrear.pagoEfectivoRecibido ? 'Aprobar membresía' : 'Comprar membresía'}
                  </GovernedButton>
              </div>

              <Separator />

              {/* Sección 2: Parametrizar */}
              <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                      <div>
                          <p className="text-xs font-semibold text-foreground">Parametrizar membresía</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                              Define el precio y condiciones de una nueva parametrización en el sistema.
                          </p>
                      </div>
                      <WidgetHelpButton
                          title="¿Cómo parametrizar una membresía?"
                          description="Define la oferta que estará disponible en el sistema y sus condiciones de cobro."
                          steps={[
                              'Ingresa un nombre, un precio mayor a cero y una descripción clara.',
                              'Selecciona el tipo de pago, producto, método de pago y la moneda correspondiente.',
                              'Si el tipo de pago no existe, créalo con Parametrizar tipo de pago.',
                              'Pulsa Crear membresía para guardar la nueva parametrización.',
                          ]}
                      />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FieldWrapper label="Nombre de la membresía" required>
                          <Input
                              placeholder="Membresía Premium"
                              value={formCrear.nombreMembresia}
                              onChange={e => updateCrear('nombreMembresia', e.target.value)}
                              className="h-9 text-sm"
                          />
                      </FieldWrapper>
                      <FieldWrapper label="Precio" required>
                          <Input
                              type="number" min={1}
                              placeholder="2000"
                              value={formCrear.precioMembresia}
                              onChange={e => updateCrear('precioMembresia', e.target.value)}
                              className="h-9 text-sm"
                          />
                      </FieldWrapper>
                  </div>

                  <FieldWrapper label="Descripción">
                      <Textarea
                          placeholder="Acceso completo a todos los beneficios MABS."
                          value={formCrear.descripcion}
                          onChange={e => updateCrear('descripcion', e.target.value)}
                          className="text-sm resize-none" rows={2}
                      />
                  </FieldWrapper>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <FieldWrapper
                          label="Tipo de pago"
                          action={
                              <GovernedButton actionId="membership.validity.open" type="button" variant="ghost" size="sm" className="h-6 shrink-0 px-2 text-xs" onClick={() => setModalVigencia(true)}>
                                  <Plus className="mr-1 h-3 w-3" /> Parametrizar
                              </GovernedButton>
                          }
                      >
                          <SelectTipoPago tipoPagos={formCrear.tipoPagos} vigenciaMembresiaId={formCrear.vigenciaMembresiaId} vigencias={vigencias}
                              onChange={v => updateCrear('vigenciaMembresiaId', v)} />
                      </FieldWrapper>
                      <FieldWrapper
                          label="Vigencia del enlace"
                          action={
                              <GovernedButton actionId="membership.validity.open" type="button" variant="ghost" size="sm" className="h-6 shrink-0 px-2 text-xs" onClick={() => setModalVigencia(true)}>
                                  <Plus className="mr-1 h-3 w-3" /> Parametrizar
                              </GovernedButton>
                          }
                      >
                          <Select value={formCrear.vigenciaAtribucionId || undefined} onValueChange={v => updateCrear('vigenciaAtribucionId', v)}>
                              <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Seleccionar vigencia" /></SelectTrigger>
                              <SelectContent>
                                  {vigencias.map(v => <SelectItem key={v.id} value={String(v.id)}>{v.nombre} · {v.tipo === 'SIN_LIMITE' ? 'Sin límite' : `${v.valor} ${v.unidad?.toLowerCase()}`}</SelectItem>)}
                              </SelectContent>
                          </Select>
                      </FieldWrapper>
                      <FieldWrapper label="Tipo de producto">
                          <SelectTipoProducto
                              value={formCrear.tipoProducto}
                              onChange={v => updateCrear('tipoProducto', v)}
                              options={tiposProducto}
                          />
                      </FieldWrapper>
                      <FieldWrapper label="Método de pago">
                          <SelectMetodoPago
                              value={formCrear.metodosPagoCodigos}
                              onChange={v => updateCrear('metodosPagoCodigos', v)}
                              options={metodosPago}
                              loading={loadingOpcionesPago}
                          />
                      </FieldWrapper>
                      <FieldWrapper label="Moneda" required>
                          <Select
                              value={formCrear.monedasId}
                              onValueChange={v => updateCrear('monedasId', v)}
                              disabled={loadingMonedas}
                          >
                              <SelectTrigger className="h-9 text-sm">
                                  <SelectValue placeholder={loadingMonedas ? <Precarga variante="linea" mensaje="Cargando" /> : 'Seleccionar moneda'} />
                              </SelectTrigger>
                              <SelectContent>
                                  {monedas.map(m => (
                                      <SelectItem key={m.id} value={m.id}>{m.monedas}</SelectItem>
                                  ))}
                              </SelectContent>
                          </Select>
                      </FieldWrapper>
                      <FieldWrapper label="Regla contable">
                          <Select
                              value={formCrear.reglaContableCodigo || '__none__'}
                              onValueChange={v => updateCrear('reglaContableCodigo', v === '__none__' ? '' : v)}
                              disabled={loadingReglasContables}
                          >
                              <SelectTrigger className="h-9 text-sm">
                                  <SelectValue placeholder={loadingReglasContables ? <Precarga variante="linea" mensaje="Cargando" /> : 'Seleccionar regla'} />
                              </SelectTrigger>
                              <SelectContent>
                                  <SelectItem value="__none__">Sin regla contable</SelectItem>
                                  {reglasContables.map(regla => (
                                      <SelectItem key={regla.codigo} value={regla.codigo}>
                                          {regla.nombre} · {regla.codigo}
                                      </SelectItem>
                                  ))}
                              </SelectContent>
                          </Select>
                      </FieldWrapper>
                  </div>
                      <div className="space-y-2 sm:col-span-2">
                          <Label>Beneficios visibles en el checkout</Label>
                          <p className="text-xs text-muted-foreground">Personaliza hasta cuatro textos. Deja vacio un beneficio para ocultarlo.</p>
                          {[0, 1, 2, 3].map(index => <Input key={index} aria-label={'Beneficio ' + (index + 1)} id={'beneficio-crear-' + index} maxLength={200} placeholder={'Beneficio ' + (index + 1)} value={formCrear.beneficios[index] || ''} onChange={event => actualizarBeneficioCrear(index, event.target.value)} />)}
                      </div>

                  <MembresiaRenovacionFields vigencias={vigencias} onParametrizarVigencias={() => setModalVigencia(true)} id="renovacion-crear" value={formCrear.renovacion} onChange={value => updateCrear('renovacion', value)} reglas={reglasContables} disabled={loadingAccion === 'parametrizar'} />
                  <GovernedButton actionId="membership.prices.create"
                      size="sm"
                      onClick={handleCrearParametrizacion}
                      disabled={!!loadingAccion}
                      className="gap-2"
                  >
                      {loadingAccion === 'parametrizar'
                          ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          : <Plus className="w-3.5 h-3.5" />
                      }
                      Crear membresía
                  </GovernedButton>
              </div>

              <Separator />

              {/* Sección 3: Tabla de membresías existentes */}
              <div className="space-y-3">
                  {/* Título + descripción */}
                  <div className="flex items-start justify-between gap-3">
                      <div>
                          <div className="flex items-center gap-2">
                              <ListFilter className="w-3.5 h-3.5 text-primary" />
                              <p className="text-xs font-semibold text-foreground">
                                  Parametrizaciones existentes
                              </p>
                              {membresias.length > 0 && (
                                  <Badge variant="secondary" className="text-[10px]">
                                      {membresias.length}
                                  </Badge>
                              )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                              Lista de todas las parametrizaciones de precio registradas en el sistema.
                              Haz click en el ícono de edición para modificar una membresía.
                          </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                          <WidgetHelpButton
                              title="¿Cómo gestionar las parametrizaciones?"
                              description="Consulta las membresías configuradas y mantén actualizados sus datos comerciales."
                              steps={[
                                  'Revisa nombre, precio, periodicidad, moneda y estado de sincronización con Wompi.',
                                  'Usa Editar para modificar los datos de una membresía existente.',
                                  'Usa Recargar para consultar nuevamente la información más reciente.',
                              ]}
                          />
                          <GovernedButton actionId="membership.payment-types.open"
                              id="btn-parametrizar-tipo-pago-membresia"
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 shrink-0 px-2 text-xs"
                              title="Se usan al ajustar la vigencia de una renovación y en los planes que aún no eligen una vigencia"
                              onClick={() => setModalTipoPago(true)}
                          >
                              Tipos de pago
                          </GovernedButton>
                          <GovernedButton actionId="membership.prices.refresh"
                              type="button"
                              onClick={cargarMembresias}
                              disabled={loadingMembresias}
                              className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                              title="Recargar tabla"
                              aria-label="Recargar parametrizaciones"
                          >
                              {loadingMembresias
                                  ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  : <RefreshCw className="w-3.5 h-3.5" />
                              }
                          </GovernedButton>
                      </div>
                  </div>

                  {/* Tabla */}
                  <div className="overflow-x-auto rounded-xl border border-border/50">
                      <table className="w-full text-xs">
                          <thead>
                              <tr className="border-b border-border/40 bg-muted/30">
                                  <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                                      Nombre
                                  </th>
                                  <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                                      Precio
                                  </th>
                                  <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">
                                      Tipo de pago
                                  </th>
                                  <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">
                                      Moneda
                                  </th>
                                  <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">
                                      Creación
                                  </th>
                                  <th className="text-center px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                                      Wompi
                                  </th>
                                  <th className="text-center px-4 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                                      Acciones
                                  </th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-border/30">
                              {loadingMembresias ? (
                                  /* Skeleton rows */
                                  Array.from({ length: 2 }).map((_, i) => (
                                      <tr key={i} className="animate-pulse">
                                          {Array.from({ length: 7 }).map((_, j) => (
                                              <td key={j} className="px-4 py-3">
                                                  <div className="h-4 rounded bg-muted/50" />
                                              </td>
                                          ))}
                                      </tr>
                                  ))
                              ) : membresias.length === 0 ? (
                                  <tr>
                                      <td colSpan={7} className="px-4 py-10 text-center">
                                          <div className="flex flex-col items-center gap-2">
                                              <DollarSign className="w-7 h-7 text-muted-foreground/30" />
                                              <span className="text-xs text-muted-foreground">
                                                  No hay parametrizaciones registradas aún.
                                              </span>
                                          </div>
                                      </td>
                                  </tr>
                              ) : (
                                  membresias.map(m => {
                                      const monedaLabel = m.monedaLabel;
                                      return (
                                          <tr key={m.id} className="hover:bg-muted/20 transition-colors">
                                              <td className="px-4 py-3 font-medium text-foreground max-w-[180px]">
                                                  <span className="truncate block" title={m.nombreMembresia}>
                                                      {m.nombreMembresia}
                                                  </span>
                                                  {m.esPrecioDefault && (
                                                      <Badge variant="outline" className="text-[10px] mt-0.5 py-0">
                                                          Default
                                                      </Badge>
                                                  )}
                                              </td>
                                              <td className="px-4 py-3 font-mono font-medium text-foreground whitespace-nowrap">
                                                  {fmt(m.precioMembresia)}
                                              </td>
                                              <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">
                                                  {m.tipoPagos || '—'}
                                              </td>
                                              <td className="px-4 py-3 hidden md:table-cell">
                                                  {monedaLabel ? (
                                                      <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[11px] font-bold">
                                                          {monedaLabel}
                                                      </span>
                                                  ) : '—'}
                                              </td>
                                              <td className="px-4 py-3 text-muted-foreground hidden lg:table-cell whitespace-nowrap">
                                                  {fmtFecha(m.creacionDate)}
                                              </td>
                                              <td className="px-4 py-3 text-center">
                                                  {m.esPrecioDefault ? (
                                                      <span className="inline-flex items-center gap-1 text-success dark:text-success">
                                                          <CheckCircle2 className="w-3.5 h-3.5" />
                                                          <span className="text-[11px] font-medium">Sincronizado</span>
                                                      </span>
                                                  ) : (
                                                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                                                          <XCircle className="w-3.5 h-3.5" />
                                                          <span className="text-[11px]">No sincronizado</span>
                                                      </span>
                                                  )}
                                              </td>
                                              <td className="px-4 py-3 text-center">
                                                  <GovernedButton actionId="membership.prices.view" type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label={'Ver detalle de ' + m.nombreMembresia} title="Ver todos los datos" onClick={() => setDetalleVisibleId(m.id)}><Eye className="h-4 w-4" /></GovernedButton>
                                                  <GovernedButton actionId="membership.prices.sync"
                                                      disabled={Boolean(loadingAccion)}
                                                      onClick={() => cambiarSincronizacion(m)}
                                                      className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] disabled:opacity-50"
                                                  >
                                                      <RefreshCw className="w-3.5 h-3.5" />
                                                      {m.esPrecioDefault ? 'Desactivar Wompi' : 'Sincronizar Wompi'}
                                                  </GovernedButton>
                                                  <GovernedButton actionId="membership.prices.edit"
                                                      disabled={Boolean(loadingAccion)}
                                                      onClick={() => abrirEditar(m)}
                                                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                                                      title="Editar membresía"
                                                  >
                                                      <Pencil className="w-3.5 h-3.5" />
                                                      Editar
                                                  </GovernedButton>
                                                  <GovernedButton actionId="membership.prices.delete" variant="ghost" size="sm" className="gap-1 text-xs text-destructive" disabled={m.esPrecioDefault || Boolean(loadingAccion)} onClick={() => void eliminarParametrizacion(m)}>
                                                      <Trash2 className="h-3.5 w-3.5" />Eliminar parametrizacion
                                                  </GovernedButton>
                                              </td>
                                          </tr>
                                      );
                                  })
                              )}
                          </tbody>
                      </table>
                  </div>
              </div>
          </CardContent>
      </Card>
  );
}
