import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { Building2, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDatosFacturacionInvitadoModal } from './hooks/useDatosFacturacionInvitadoModal';
import { DatosFacturacionInvitadoModalProps } from './hooks/datosFacturacionInvitadoModalTipos';
export { readDatosFacturacionInvitado } from './hooks/datosFacturacionInvitadoModalTipos';
export type { TipoPersonaFacturacion, DatosFacturacionBase, DatosFacturacionNatural, DatosFacturacionJuridica, DatosFacturacionInvitado } from './hooks/datosFacturacionInvitadoModalTipos';

export { DATOS_FACTURACION_INVITADO_KEY } from '@/app/utils/billingStorageKey';

export default function DatosFacturacionInvitadoModal(props: DatosFacturacionInvitadoModalProps): React.ReactElement {
  const { open, onOpenChange } = props;
  const {
    facturarOtro,
    cambiarDestinatario,
    solicitarCodigo,
    validarCodigo,
    tiposDocumentoDisponibles,
    ciudadesDisponibles,
    validacionDocumento,
    setField,
    handleTipoPersona,
    handleSubmit,
    draft,
    setDraft,
    submitting,
    catalogos,
    loadingCatalogos,
    catalogosError,
    formError,
    buscandoTercero,
    terceroEncontrado,
    bloqueadoPorPerfilCliente,
    requiereVerificacion,
    correoEnmascarado,
    codigoEnviado,
    codigoVerificacion,
    setCodigoVerificacion,
    verificandoCodigo,
  } = useDatosFacturacionInvitadoModal(props);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto overscroll-contain sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Datos para facturacion</DialogTitle>
          <DialogDescription>
            Completa los datos que se incluiran en la factura de tu compra.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-5" onSubmit={handleSubmit}>
          {props.permitirOtro && <fieldset className="space-y-2 rounded-md border p-3">
            <legend className="px-1 text-sm font-medium">A quien facturamos esta compra?</legend>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant={!facturarOtro ? 'default' : 'outline'} aria-pressed={!facturarOtro} onClick={() => cambiarDestinatario(false)}>Usar mis datos</Button>
              <Button type="button" variant={facturarOtro ? 'default' : 'outline'} aria-pressed={facturarOtro} onClick={() => cambiarDestinatario(true)}>Facturar a otra persona</Button>
            </div>
            <p className="text-xs text-muted-foreground">{facturarOtro ? 'Estos datos se usaran solo en esta compra y no cambiaran tu perfil.' : 'Precargamos los datos de tu cuenta. Revisa y completa lo que falte.'}</p>
          </fieldset>}
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={draft.tipoPersona === 'NATURAL' ? 'default' : 'outline'}
              disabled={bloqueadoPorPerfilCliente}
              onClick={() => handleTipoPersona('NATURAL')}
            >
              <UserRound className="mr-2 h-4 w-4" />
              Persona natural
            </Button>
            <Button
              type="button"
              variant={draft.tipoPersona === 'JURIDICA' ? 'default' : 'outline'}
              disabled={bloqueadoPorPerfilCliente}
              onClick={() => handleTipoPersona('JURIDICA')}
            >
              <Building2 className="mr-2 h-4 w-4" />
              Empresa
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="factura-tipo-documento">Tipo de documento</Label>
              <Select
                value={draft.tipoDocumento}
                onValueChange={(value) => setField('tipoDocumento', value)}
                disabled={loadingCatalogos || bloqueadoPorPerfilCliente}
              >
                <SelectTrigger id="factura-tipo-documento">
                  <SelectValue placeholder="Selecciona tipo" />
                </SelectTrigger>
                <SelectContent>
                  {tiposDocumentoDisponibles.map((tipo) => (
                    <SelectItem key={tipo.id} value={tipo.codigo}>{tipo.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="factura-numero-documento">Numero de documento</Label>
              <Input
                id="factura-numero-documento"
                required
                inputMode={validacionDocumento?.soloNumeros ? 'numeric' : 'text'}
                minLength={validacionDocumento?.minLength}
                maxLength={validacionDocumento?.maxLength}
                pattern={validacionDocumento?.soloNumeros ? '[0-9]+' : '[a-zA-Z0-9]+'}
                value={draft.numeroDocumento}
                readOnly={bloqueadoPorPerfilCliente}
                onChange={(e) => {
                  const limpio = validacionDocumento?.soloNumeros
                    ? e.target.value.replace(/\D/g, '')
                    : e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
                  setField('numeroDocumento', limpio);
                }}
              />
              {validacionDocumento ? <p className="text-xs text-muted-foreground">{validacionDocumento.descripcion}</p> : null}
              {buscandoTercero ? <p className="text-xs text-muted-foreground"><Precarga variante="linea" mensaje="Consultando tercero" /></p> : null}
              {requiereVerificacion && !terceroEncontrado ? (
                <div className="space-y-2 rounded-md border border-primary/40 p-3">
                  <p className="text-xs">
                    Este documento ya está registrado. Para completar tus datos, verifica tu identidad con un código
                    enviado a {correoEnmascarado || 'tu correo registrado'}.
                  </p>
                  {codigoEnviado ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        aria-label="Código de verificación"
                        inputMode="numeric"
                        maxLength={6}
                        className="h-8 w-32 [appearance:textfield]"
                        placeholder="000000"
                        value={codigoVerificacion}
                        onChange={(e) => setCodigoVerificacion(e.target.value.replace(/\D/g, ''))}
                      />
                      <Button type="button" size="sm" disabled={verificandoCodigo || codigoVerificacion.length !== 6} onClick={() => void validarCodigo()}>
                        Validar
                      </Button>
                      <Button type="button" size="sm" variant="outline" disabled={verificandoCodigo} onClick={() => void solicitarCodigo()}>
                        Reenviar
                      </Button>
                      <Button type="button" size="sm" variant="ghost" disabled={submitting} onClick={() => onOpenChange(false)}>
                        Cancelar
                      </Button>
                    </div>
                  ) : (
                    <Button type="button" size="sm" disabled={verificandoCodigo} onClick={() => void solicitarCodigo()}>
                      Enviar código
                    </Button>
                  )}
                </div>
              ) : null}
              {terceroEncontrado && !bloqueadoPorPerfilCliente ? (
                <p className="text-xs text-success">Tercero encontrado. Datos autocompletados.</p>
              ) : null}
              {bloqueadoPorPerfilCliente ? (
                <p className="text-xs font-medium text-primary">
                  Este documento tiene perfil de cliente. Nombre, correo y teléfono se toman del perfil;
                  aquí puedes actualizar la dirección y la ciudad del pedido.
                </p>
              ) : null}
            </div>
            {draft.tipoPersona === 'NATURAL' ? (
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="factura-nombre-completo">Nombre completo</Label>
                <Input
                  id="factura-nombre-completo"
                  required
                  readOnly={bloqueadoPorPerfilCliente}
                  value={draft.nombreCompleto}
                  onChange={(e) => setField('nombreCompleto', e.target.value)}
                />
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="factura-dv">Digito de verificacion</Label>
                  <Input id="factura-dv" required maxLength={1} pattern="[0-9]" value={draft.dv} onChange={(e) => setField('dv', e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="factura-razon-social">Razon social</Label>
                  <Input id="factura-razon-social" required value={draft.razonSocial} onChange={(e) => setField('razonSocial', e.target.value)} />
                </div>
              </>
            )}
            <div className="space-y-2">
              <Label htmlFor="factura-email">Correo electronico</Label>
              <Input
                id="factura-email"
                required
                type="email"
                readOnly={bloqueadoPorPerfilCliente}
                value={draft.email}
                onChange={(e) => setField('email', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="factura-telefono">Telefono</Label>
              <Input
                id="factura-telefono"
                required
                type="tel"
                readOnly={bloqueadoPorPerfilCliente}
                value={draft.telefono}
                onChange={(e) => setField('telefono', e.target.value)}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="factura-direccion">Dirección / nomenclatura</Label>
              <Input id="factura-direccion" required value={draft.direccion} onChange={(e) => setField('direccion', e.target.value)} />
              {bloqueadoPorPerfilCliente ? (
                <p className="text-xs text-muted-foreground">
                  Al continuar, esta dirección se sincronizará con tu Perfil Cliente y el tercero de facturación.
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="factura-departamento">Departamento</Label>
              <Select
                value={draft.departamentoId}
                onValueChange={(value) => {
                  const departamento = catalogos.departamentos.find((item) => item.departamentoId === value);
                  setDraft((current) => ({ ...current, departamentoId: value, departamento: departamento?.nombre || '', ciudadId: '', ciudad: '' }));
                }}
                disabled={loadingCatalogos}
              >
                <SelectTrigger id="factura-departamento"><SelectValue placeholder="Selecciona departamento" /></SelectTrigger>
                <SelectContent>
                  {catalogos.departamentos.map((item) => (
                    <SelectItem key={item.departamentoId} value={item.departamentoId}>{item.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="factura-ciudad">Ciudad</Label>
              <Select
                value={draft.ciudadId}
                onValueChange={(value) => {
                  const ciudad = ciudadesDisponibles.find((item) => item.ciudadId === value);
                  setDraft((current) => ({ ...current, ciudadId: value, ciudad: ciudad?.nombre || '' }));
                }}
                disabled={!draft.departamentoId || loadingCatalogos}
              >
                <SelectTrigger id="factura-ciudad"><SelectValue placeholder={draft.departamentoId ? 'Selecciona ciudad' : 'Primero el departamento'} /></SelectTrigger>
                <SelectContent>
                  {ciudadesDisponibles.map((item) => (
                    <SelectItem key={item.ciudadId} value={item.ciudadId}>{item.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {catalogosError || formError ? <p className="text-sm text-destructive">{catalogosError || formError}</p> : null}

          <DialogFooter className="sticky bottom-0 z-10 flex-col gap-2 border-t bg-background py-3 sm:flex-row">
            <Button className="min-h-11 w-full sm:w-auto" type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              Cancelar
            </Button>
            <Button className="min-h-11 w-full sm:w-auto" type="submit" disabled={submitting || loadingCatalogos || Boolean(catalogosError)}>
              {submitting ? 'Guardando...' : 'Continuar al pago'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );

}
