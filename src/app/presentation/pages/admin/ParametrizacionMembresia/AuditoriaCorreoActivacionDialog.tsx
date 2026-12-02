import Precarga from '@/app/presentation/components/common/Precarga';
import { ChevronLeft, ChevronRight, Loader2, MailCheck, Pencil, RefreshCw, Send } from 'lucide-react';
import ConfigWebhookBrevoPanel from './ConfigWebhookBrevoPanel';
import { resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { MEMBERSHIP_ACTION_IDS } from '@/app/presentation/actions/registry/governedActionCatalog';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useAuditoriaCorreoActivacionDialog } from './hooks/useAuditoriaCorreoActivacionDialog';
import { ETIQUETA, CLASE_ESTADO, ETIQUETA_ENTREGA, CLASE_ENTREGA, ESTADOS_ENTREGA_CON_ERROR, ORIGEN, fecha, monto, Props } from './hooks/auditoriaCorreoActivacionDialogTipos';

/**
 * Capas y carga:
 * - Carga: directa (mismo chunk que ParametrizacionMembresia); siempre montado.
 * - Componente -> hook (ParametrizacionMembresia/hooks/useAuditoriaCorreoActivacionDialog.ts) -> auditoriaCorreoActivacionDialogService -> cliente HTTP / socket.
 * - Peticiones: solo con el dialogo abierto; por apertura, pagina, filtros y acciones.
 * - Recarga y cache: tras cada accion y por evento de socket de correo; cache NO EXISTE.
 */
export default function AuditoriaCorreoActivacionDialog(props: Props) {
  const { open, onClose } = props;
  const {
    abrirEdicion,
    guardarCorreo,
    reenviar,
    cambiarFiltro,
    totalPaginas,
    resumen,
    filtro,
    busqueda,
    setBusqueda,
    pagina,
    setPagina,
    data,
    cargando,
    error,
    setRecarga,
    reenviando,
    editando,
    setEditando,
    correoNuevo,
    setCorreoNuevo,
    reenviarAlGuardar,
    setReenviarAlGuardar,
    guardando,
  } = useAuditoriaCorreoActivacionDialog(props);

  return (
    <Dialog open={open} onOpenChange={(abierto) => { if (!abierto) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><MailCheck className="h-5 w-5" />Auditoría de correos de activación</DialogTitle>
          <DialogDescription>
            Pagos aprobados con membresía activa y el estado del correo «Tu membresía fue activada».
          </DialogDescription>
        </DialogHeader>

        <ConfigWebhookBrevoPanel open={open} />

        <div className="flex flex-wrap items-center gap-2">
          {resumen.map(({ valor, texto, cantidad }) => (
            <button
              key={texto}
              type="button"
              onClick={() => cambiarFiltro(valor)}
              aria-pressed={filtro === valor}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${filtro === valor ? 'bg-primary text-primary-foreground border-primary' : 'bg-muted/40 hover:bg-muted'}`}
            >
              {texto}{cantidad !== undefined ? ` · ${cantidad}` : ''}
            </button>
          ))}
          <div className="ml-auto flex w-full items-center gap-2 sm:w-auto">
            <Input
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Buscar por correo o referencia"
              aria-label="Buscar por correo o referencia"
              className="h-9 sm:w-64"
            />
            <GovernedButton
              actionId={MEMBERSHIP_ACTION_IDS.OPEN_EMAIL_AUDIT}
              type="button"
              variant="outline"
              size="icon"
              aria-label="Actualizar"
              title="Actualizar"
              onClick={() => setRecarga((n) => n + 1)}
            >
              <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
            </GovernedButton>
          </div>
        </div>

        {error ? (
          <p role="alert" className="text-sm text-destructive">{error}</p>
        ) : !data ? (
          <Precarga variante="seccion" mensaje="Cargando auditoría" />
        ) : data.filas.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No hay registros para el filtro seleccionado.</p>
        ) : (
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <caption className="sr-only">Auditoría de correos de activación de membresía</caption>
              <thead className="bg-muted/30 text-left">
                <tr>
                  {['Usuario', 'Referencia', 'Monto', 'Membresía activada', 'Correo', 'Detalle', 'Acción'].map((titulo) => (
                    <th key={titulo} scope="col" className="px-3 py-2 font-medium">{titulo}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.filas.map((fila) => (
                  <tr key={resolveEntityPublicId(fila) || fila.referenciaPersonalizada} className="border-t align-top">
                    <td className="px-3 py-2">
                      <div className="font-medium">{fila.usuario?.nombre_cliente || fila.usuario?.correo || fila.emailCliente}</div>
                      <div className="text-xs text-muted-foreground">{fila.usuario?.correo || fila.emailCliente}</div>
                    </td>
                    <td className="px-3 py-2 font-mono text-xs break-all">{fila.referenciaPersonalizada}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{monto(fila)}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{fecha(fila.membresia?.fechaActivacion)}</td>
                    <td className="px-3 py-2">
                      {(() => {
                        const entrega = fila.emailActivacionEstadoEntrega || '';
                        const conError = fila.estadoCorreo === 'ERROR' && ESTADOS_ENTREGA_CON_ERROR.includes(entrega);
                        const texto = entrega && ETIQUETA_ENTREGA[entrega] ? ETIQUETA_ENTREGA[entrega] : ETIQUETA[fila.estadoCorreo];
                        const clase = conError ? CLASE_ESTADO.ERROR : (CLASE_ENTREGA[entrega] || CLASE_ESTADO[fila.estadoCorreo]);
                        return <Badge variant="outline" className={clase}>{texto}</Badge>;
                      })()}
                    </td>
                    <td className="px-3 py-2 text-xs text-muted-foreground">
                      {fila.estadoCorreo === 'ENVIADO' && <div>Enviado: {fecha(fila.emailActivacionEnviadoAt)}</div>}
                      {fila.emailActivacionEntregadoAt && <div>Entregado: {fecha(fila.emailActivacionEntregadoAt)}</div>}
                      {fila.emailActivacionAbiertoAt && <div>Abierto: {fecha(fila.emailActivacionAbiertoAt)}</div>}
                      {fila.emailActivacionMotivoEntrega && <div className="text-destructive break-words">{fila.emailActivacionMotivoEntrega}</div>}
                      {fila.estadoCorreo === 'ERROR' && <div className="text-destructive break-words">{fila.emailActivacionError}</div>}
                      {fila.estadoCorreo === 'PENDIENTE' && <div>Sin envío registrado</div>}
                      {fila.emailActivacionOrigen && <div>Origen: {ORIGEN[fila.emailActivacionOrigen] || fila.emailActivacionOrigen}</div>}
                      {Number(fila.emailActivacionReenvios) > 0 && <div>Reenvíos manuales: {fila.emailActivacionReenvios}</div>}
                      {Number(fila.emailActivacionIntentos) > 0 && <div>Envíos automáticos: {fila.emailActivacionIntentos}</div>}
                      {fila.registroCompleto
                        ? <div>Registro completado: se dejó de enviar</div>
                        : fila.estadoCorreo === 'ENVIADO' && <div>Se recuerda cada 24 h hasta completar el registro</div>}
                    </td>
                    <td className="px-3 py-2">
                      {fila.registroCompleto ? (
                        <span className="text-xs text-muted-foreground">Registro completado</span>
                      ) : (
                        <div className="flex flex-col gap-1.5">
                          <GovernedButton
                            actionId={MEMBERSHIP_ACTION_IDS.RESEND_EMAIL_AUDIT}
                            type="button"
                            size="sm"
                            variant="outline"
                            className="gap-1.5 whitespace-nowrap"
                            disabled={reenviando !== null}
                            onClick={() => void reenviar(fila)}
                          >
                            {reenviando === resolveEntityPublicId(fila)
                              ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              : <Send className="h-3.5 w-3.5" />}
                            Reenviar correo
                          </GovernedButton>
                          <GovernedButton
                            actionId={MEMBERSHIP_ACTION_IDS.EDIT_EMAIL_AUDIT}
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="gap-1.5 whitespace-nowrap"
                            onClick={() => abrirEdicion(fila)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Editar correo
                          </GovernedButton>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <DialogFooter className="items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <GovernedButton
              actionId={MEMBERSHIP_ACTION_IDS.OPEN_EMAIL_AUDIT}
              type="button" variant="outline" size="icon" aria-label="Página anterior"
              disabled={pagina <= 1 || cargando} onClick={() => setPagina((p) => Math.max(1, p - 1))}
            ><ChevronLeft className="h-4 w-4" /></GovernedButton>
            <span>Página {pagina} de {totalPaginas} · {data?.total ?? 0} registros</span>
            <GovernedButton
              actionId={MEMBERSHIP_ACTION_IDS.OPEN_EMAIL_AUDIT}
              type="button" variant="outline" size="icon" aria-label="Página siguiente"
              disabled={pagina >= totalPaginas || cargando} onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
            ><ChevronRight className="h-4 w-4" /></GovernedButton>
          </div>
          <GovernedButton actionId={MEMBERSHIP_ACTION_IDS.CLOSE_EMAIL_AUDIT} type="button" variant="outline" onClick={onClose}>Cerrar</GovernedButton>
        </DialogFooter>
      </DialogContent>

      <Dialog open={editando !== null} onOpenChange={(abierto) => { if (!abierto && !guardando) setEditando(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Pencil className="h-4 w-4" />Editar correo del destinatario</DialogTitle>
            <DialogDescription>
              Corrige la dirección si el usuario la escribió mal. Solo es posible mientras el usuario no haya completado su registro.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <label className="block text-sm font-medium" htmlFor="auditoria-correo-nuevo">Correo electrónico</label>
            <Input
              id="auditoria-correo-nuevo"
              type="email"
              value={correoNuevo}
              onChange={(event) => setCorreoNuevo(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') void guardarCorreo(); }}
              autoComplete="off"
              disabled={guardando}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={reenviarAlGuardar}
                onChange={(event) => setReenviarAlGuardar(event.target.checked)}
                disabled={guardando}
              />
              Reenviar el correo de activación a la nueva dirección
            </label>
          </div>
          <DialogFooter>
            <GovernedButton actionId={MEMBERSHIP_ACTION_IDS.CLOSE_EMAIL_AUDIT} type="button" variant="outline" disabled={guardando} onClick={() => setEditando(null)}>
              Cancelar
            </GovernedButton>
            <GovernedButton actionId={MEMBERSHIP_ACTION_IDS.EDIT_EMAIL_AUDIT} type="button" disabled={guardando} onClick={() => void guardarCorreo()}>
              {guardando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar
            </GovernedButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  );

}
