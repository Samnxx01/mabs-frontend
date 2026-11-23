import CheckoutDesglosePrecio from '@/app/presentation/components/checkout/CheckoutDesglosePrecio';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React from 'react';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Check, Truck, Loader2, CreditCard, ArrowLeft, UserRound, Minus, Plus } from 'lucide-react';
import { type CartItem } from '@/types/common';
import carritoService from '../../../services/carritoService';
import MembershipStepContent from '@/components/membership/MembershipStepContent';
import CloudflareVerificacionModal, { CloudflareEstadoBadge } from '@/app/presentation/components/common/CloudflareVerificacionModal';
import DatosFacturacionInvitadoModal from '@/app/presentation/components/carrito/DatosFacturacionInvitadoModal';
import { type DatosFacturacionInvitado } from '@/app/presentation/components/carrito/DatosFacturacionInvitadoModal';
import { clearCheckoutSessionCompleta } from '@/app/utils/checkoutSessionCache';
import CheckoutConfirmacionDetalle from '@/app/presentation/components/checkout/CheckoutConfirmacionDetalle';
import CheckoutCarritoVacio from '@/app/presentation/components/checkout/CheckoutCarritoVacio';
import { useCheckout } from './hooks/useCheckout';
import { STEPS, StepperProps } from './hooks/checkoutTipos';

const CustomStepper = ({ activeStep }: StepperProps): React.ReactElement => (
  <div className="flex justify-between items-center mb-10 relative after:absolute after:inset-x-0 after:top-[18px] after:h-0.5 after:-translate-y-1/2 after:bg-border after:z-0">
    {STEPS.map((label, index) => {
      const isCompleted = index < activeStep;
      const isActive = index === activeStep;
      return (
        <div key={label} className="flex flex-col items-center w-full z-10">
          <div
            className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ring-4 ring-background transition-colors
            ${isCompleted || isActive ? 'bg-button text-button-foreground' : 'bg-card text-muted-foreground border border-input'}`}
          >
            {isCompleted ? <Check className="w-4 h-4" /> : index + 1}
          </div>
          <span
            className={`mt-2 text-xs sm:text-sm font-medium text-center px-1 ${
              isActive ? 'text-primary font-semibold' : 'text-foreground'
            }`}
          >
            {label}
          </span>
        </div>
      );
    })}
  </div>
);


export default function Checkout(): React.ReactElement {
  const {
    navigate,
    cambiarCantidadLinea,
    datosFacturacion,
    totalFinal,
    subtotalBruto,
    descuentoProductos,
    baseGravable,
    ivaIncluido,
    subtotalSinIvaDirecto,
    nombreTercero,
    cloudflareGate,
    pagoRechazadoRef,
    salirTrasPagoDeclinado,
    cancelarPedidoActivo,
    reintentarPagoDeclinado,
    resolverCarritoIdParaCheckout,
    continuarConDatosFacturacion,
    solicitarTerceroParaPago,
    seleccionarTerceroAlterno,
    retornoPago,
    activeStep,
    setActiveStep,
    preparing,
    setPreparing,
    billingGuestOpen,
    setBillingGuestOpen,
    datosTerceroSugeridos,
    facturarATerceroAlterno,
    setFacturarATerceroAlterno,
    modalSoloSeleccion,
    setModalSoloSeleccion,
    datosFacturacionSesion,
    setDatosFacturacionSesion,
    pagoPreparado,
    cancelandoPedido,
    carritoIdPago,
    pedidoConfirmado,
    lineaActualizando,
    user,
    cartItems,
    totalDescuentoCodigo,
    detalleImpuestos,
    backendCartId,
    cargandoCarrito,
    carritoCancelado,
    paying,
    monitoreandoPago,
    pagoEnviadoAWompi,
    pagoRechazado,
    mensajePagoRechazado,
    qrPago,
    formDataForMembershipUi,
    handleFormChange,
    verificarEstadoPagoAhora,
    captcha,
  } = useCheckout();

  if (!cargandoCarrito && cartItems.length === 0 && activeStep !== 2 && (carritoCancelado || (activeStep === 0 && !pagoPreparado))
    && !pedidoConfirmado && !retornoPago.transactionId && !retornoPago.reference) {
    return <CheckoutCarritoVacio onVerProductos={() => navigate('/productos')} />;
  }

  return (
    <div className="container min-w-0 max-w-4xl max-h-[100dvh] overflow-y-auto overscroll-y-contain sm:max-h-none sm:overflow-visible mx-auto py-8 px-4">
      <DatosFacturacionInvitadoModal
        open={billingGuestOpen}
        onOpenChange={(open) => {
          setBillingGuestOpen(open);
          if (!open && modalSoloSeleccion && !datosFacturacionSesion?.esTerceroAlterno) {
            setFacturarATerceroAlterno(false);
            setModalSoloSeleccion(false);
          }
        }}
        persistDraft={false}
        initialData={facturarATerceroAlterno ? null : datosTerceroSugeridos}
        onContinue={async (datos) => {
          const datosSeleccionados: DatosFacturacionInvitado = {
            ...datos,
            esTerceroAlterno: facturarATerceroAlterno,
          };
          if (!modalSoloSeleccion) {
            setBillingGuestOpen(false);
            await continuarConDatosFacturacion(datosSeleccionados);
            return;
          }

          setPreparing(true);
          try {
            const carritoId = await resolverCarritoIdParaCheckout();
            if (!carritoId) throw new Error('No se encontró el carrito.');
            const carrito = await carritoService.guardarDatosFacturacion(carritoId, datosSeleccionados);
            setDatosFacturacionSesion(carrito.datosFacturacion || datosSeleccionados);
            setBillingGuestOpen(false);
          } catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo guardar el tercero.');
          } finally {
            setPreparing(false);
          }
        }}
      />

      <h1 className="text-3xl font-bold mb-8 text-center">Finalizar Compra</h1>
      <CustomStepper activeStep={activeStep} />

      <div className="flex justify-center">
        {activeStep === 0 && (
          <Card className="w-full max-w-2xl shadow-xl border">
            <CardContent className="p-6 sm:p-8">
              <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                <Truck className="w-5 h-5 text-primary" /> Revisión del Pedido
              </h2>

              <div className="space-y-3 mb-6">
                {cartItems.map((item: CartItem) => (
                  <div
                    key={String(item.id) + (item.color?.pantone || '')}
                    className="rounded-md border border-border p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
                      <ImagenDinamica
                        src={item.image}
                        alt={item.name}
                        className="w-12 h-12 object-cover rounded-md flex-shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-medium">{item.name}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>${item.price.toLocaleString('es-CO')} ×</span>
                          <div className="inline-flex items-center rounded-md border border-border">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              aria-label="Disminuir cantidad"
                              disabled={item.quantity <= 1 || lineaActualizando !== null || preparing}
                              onClick={() => void cambiarCantidadLinea(item, item.quantity - 1)}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="min-w-6 text-center font-medium tabular-nums text-foreground">
                              {lineaActualizando === String(item.backendItemId || item.id)
                                ? <Loader2 className="mx-auto h-3 w-3 animate-spin" />
                                : item.quantity}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6"
                              aria-label="Aumentar cantidad"
                              disabled={lineaActualizando !== null || preparing}
                              onClick={() => void cambiarCantidadLinea(item, item.quantity + 1)}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                      <p className="ml-auto whitespace-nowrap font-semibold tabular-nums">
                        ${Number(item.totalConImpuestos ?? item.netSubtotal ?? item.price * item.quantity).toLocaleString('es-CO')}
                      </p>
                    </div>
                    <div className="mt-2 space-y-1 border-t border-border pt-2 text-xs text-muted-foreground">
                      {Number(item.grossSubtotal || 0) > Number(item.netSubtotal || 0) && (
                        <div className="flex justify-between">
                          <span>Descuento del producto</span>
                          <span>- ${(Number(item.grossSubtotal) - Number(item.netSubtotal)).toLocaleString('es-CO')}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>Base</span>
                        <span>${Number(item.baseImponible ?? item.netSubtotal ?? 0).toLocaleString('es-CO')}</span>
                      </div>
                      {(item.detalleImpuestos ?? []).length > 0 ? item.detalleImpuestos?.map((impuesto) => (
                        <div key={`${item.backendItemId}-${impuesto.codigo}`} className="flex justify-between">
                          <span>{impuesto.nombre || impuesto.codigo} ({Number(impuesto.tarifa || 0).toLocaleString('es-CO')}%)</span>
                          <span>+ ${Number(impuesto.valor || 0).toLocaleString('es-CO')}</span>
                        </div>
                      )) : (
                        <div className="flex justify-between"><span>IVA</span><span>No aplica</span></div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <Separator className="mb-4" />

              <div className="mb-6"><CheckoutDesglosePrecio subtotalSinIvaDirecto={subtotalSinIvaDirecto} ivaIncluido={ivaIncluido} baseGravable={baseGravable} subtotalBruto={subtotalBruto} descuentoProductos={descuentoProductos} totalDescuentoCodigo={totalDescuentoCodigo} detalleImpuestos={detalleImpuestos} totalFinal={totalFinal} /></div>

              <div className="mb-6 rounded-md border border-border bg-muted/30 p-4 text-sm">
                <div className="flex items-center gap-2 font-semibold">
                  <UserRound className="h-4 w-4" />
                  Tercero para facturación
                </div>
                {datosFacturacion ? (
                  <div className="mt-2 text-muted-foreground">
                    <p className="font-medium text-foreground">{nombreTercero}</p>
                    <p>{datosFacturacion.tipoDocumento} {datosFacturacion.numeroDocumento} · {datosFacturacion.email}</p>
                    <p>{datosFacturacion.direccion}, {datosFacturacion.ciudad}</p>
                  </div>
                ) : (
                  <p className="mt-2 text-muted-foreground">
                    {user
                      ? 'Se usará automáticamente el tercero registrado en tu perfil. Si aún no tienes uno, te pediremos registrarlo al continuar.'
                      : 'Inicia sesión o indica el tercero que figurará en la factura al continuar.'}
                  </p>
                )}
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    size="sm"
                    variant={datosFacturacion?.esTerceroAlterno ? 'default' : 'outline'}
                    disabled={preparing}
                    onClick={seleccionarTerceroAlterno}
                  >
                    Facturar a uno diferente
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button type="button" variant="outline" className="min-h-12 flex-1 text-destructive"
                  disabled={preparing || cancelandoPedido} onClick={() => void cancelarPedidoActivo()}>
                  {cancelandoPedido ? 'Cancelando...' : 'Cancelar compra'}
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 h-12"
                  onClick={() => {
                    void (async () => {
                      if (pagoRechazadoRef.current) {
                        await salirTrasPagoDeclinado();
                      }
                      navigate('/carrito');
                    })();
                  }}
                >
                  Volver al carrito
                </Button>
                <Button
                  className="flex-1 h-12 font-semibold"
                  onClick={() => { void solicitarTerceroParaPago(); }}
                  disabled={preparing || cartItems.length === 0 || lineaActualizando !== null}
                >
                  {preparing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Preparando…
                    </>
                  ) : (
                    'Continuar al pago'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {activeStep === 1 && pagoPreparado && (
          <Card className="w-full max-w-2xl shadow-xl border">
            <CardContent className="p-6 sm:p-8">
              {datosFacturacion && (
                <div className="mb-6 rounded-md border border-border bg-muted/30 p-4 text-sm text-foreground">
                  <p className="font-semibold">Tercero que realiza la compra</p>
                  <p className="mt-1">{nombreTercero}</p>
                  <p className="text-muted-foreground">
                    {datosFacturacion.tipoDocumento} {datosFacturacion.numeroDocumento} · {datosFacturacion.email}
                  </p>
                  <p className="text-muted-foreground">{datosFacturacion.telefono}</p>
                </div>
              )}
              <p className="text-xs uppercase tracking-wide text-primary font-semibold mb-1">
                Paso 2 de 3
              </p>
              <div className="mb-5 flex items-center justify-between rounded-md border border-border bg-muted/30 p-4">
                <span className="text-sm font-medium text-foreground">Total a pagar</span>
                <div className="text-right">
                  <p className="text-xl font-bold text-primary">${totalFinal.toLocaleString('es-CO')}</p>
                  <p className="text-xs text-muted-foreground">COP</p>
                </div>
              </div>
              <details className="mb-5 rounded-md border border-border p-4">
                <summary className="cursor-pointer text-sm font-semibold">Ver desglose del precio</summary>
                <div className="mt-3"><CheckoutDesglosePrecio subtotalSinIvaDirecto={subtotalSinIvaDirecto} ivaIncluido={ivaIncluido} baseGravable={baseGravable} subtotalBruto={subtotalBruto} descuentoProductos={descuentoProductos} totalDescuentoCodigo={totalDescuentoCodigo} detalleImpuestos={detalleImpuestos} totalFinal={totalFinal} /></div>
              </details>
              <MembershipStepContent
                step={2}
                formData={formDataForMembershipUi}
                handleFormChange={handleFormChange}
                MEMBERSHIP_PRICE={totalFinal}
                token=""
                contextoPago="PRODUCTO"
                carritoId={carritoIdPago || backendCartId || undefined}
              />

              {formDataForMembershipUi.paymentInfo.paymentMethod === 'qr'
                && pagoEnviadoAWompi
                && !pagoRechazado && (
                <div className="mt-5 rounded-xl border border-primary/25 bg-background p-5 text-center">
                  <p className="font-semibold text-foreground">Escanea el QR para pagar</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Abre una aplicación compatible, escanea el código y confirma el pago.
                  </p>
                  {qrPago?.image ? (
                    <ImagenDinamica
                      src={qrPago.image.startsWith('data:')
                        ? qrPago.image
                        : `data:image/svg+xml;base64,${qrPago.image}`}
                      alt="Código QR de pago Wompi"
                      className="mx-auto mt-4 h-64 w-64 max-w-full rounded-lg bg-white p-3"
                    />
                  ) : (
                    <div className="mx-auto mt-4 flex h-64 w-64 max-w-full items-center justify-center rounded-lg bg-muted">
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                  )}
                  <p className="mt-3 text-xs text-muted-foreground">
                    No cierres esta página; confirmaremos el pago automáticamente.
                  </p>
                </div>
              )}
              {pagoRechazado && !paying && (
                <div
                  role="alert"
                  className="mt-4 text-sm rounded-md border border-destructive/40 bg-destructive/10 text-destructive p-4"
                >
                  <p className="font-semibold">Pago rechazado</p>
                  <p className="mt-1 text-destructive/90">
                    {mensajePagoRechazado}
                  </p>
                  <div className="mt-3 flex flex-col sm:flex-row flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="border-destructive/50 text-destructive hover:bg-destructive/10"
                      disabled={cancelandoPedido}
                      onClick={() => void reintentarPagoDeclinado()}
                    >
                      Reintentar pago
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="text-destructive hover:bg-destructive/10"
                      disabled={cancelandoPedido}
                      onClick={() => void salirTrasPagoDeclinado()}
                    >
                      Otro pedido
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="text-destructive hover:bg-destructive/10"
                      disabled={cancelandoPedido}
                      onClick={() => void cancelarPedidoActivo()}
                    >
                      Cancelar pedido
                    </Button>
                  </div>
                </div>
              )}

              {((monitoreandoPago && pagoEnviadoAWompi) || paying) && !pagoRechazado && (
                <p className="mt-4 text-sm text-muted-foreground rounded-md border border-primary/20 bg-primary/5 p-3">
                  {paying
                    ? formDataForMembershipUi.paymentInfo.paymentMethod === 'pse'
                      ? 'Redirigiendo a la pasarela PSE…'
                      : 'Enviando el pago a Wompi…'
                    : formDataForMembershipUi.paymentInfo.paymentMethod === 'pse'
                      ? 'Completa el pago en tu banco. Al volver, verificaremos el estado.'
                      : formDataForMembershipUi.paymentInfo.paymentMethod === 'card'
                        ? 'Procesando el pago con tarjeta. Al aprobarse, pasarás automáticamente a confirmación.'
                        : 'Esperando confirmación en Nequi. Al aprobar, pasarás automáticamente a confirmación.'}
                </p>
              )}

              {!pagoRechazado
                && monitoreandoPago
                && pagoEnviadoAWompi
                && (formDataForMembershipUi.paymentInfo.paymentMethod === 'nequi'
                  || formDataForMembershipUi.paymentInfo.paymentMethod === 'card'
                  || formDataForMembershipUi.paymentInfo.paymentMethod === 'qr') && (
                <div className="flex flex-col sm:flex-row gap-2 mt-4">
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1"
                    disabled={paying}
                    onClick={() => void verificarEstadoPagoAhora()}
                  >
                    {formDataForMembershipUi.paymentInfo.paymentMethod === 'card'
                      ? 'Verificar pago con tarjeta'
                      : 'Ya aprobé en Nequi'}
                  </Button>
                </div>
              )}

              {!pagoRechazado
                && formDataForMembershipUi.paymentInfo.paymentMethod === 'pse'
                && !monitoreandoPago
                && !paying && (
                <div className="flex flex-col sm:flex-row gap-2 mt-4">
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1"
                    disabled={paying}
                    onClick={() => void verificarEstadoPagoAhora()}
                  >
                    Verificar pago PSE
                  </Button>
                </div>
              )}

              <CloudflareEstadoBadge captcha={captcha} />
              <CloudflareVerificacionModal
                open={cloudflareGate.abierto}
                onOpenChange={cloudflareGate.onOpenChange}
                captcha={captcha}
                contexto="el pago de tu pedido"
              />

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-between mt-8 pt-4 border-t">
                <Button
                  variant="ghost"
                  onClick={() => {
                    if (pagoRechazado) {
                      void salirTrasPagoDeclinado();
                      return;
                    }
                    setActiveStep(0);
                  }}
                  disabled={paying || cancelandoPedido}
                >
                  <ArrowLeft className="w-4 h-4 mr-1" /> Anterior
                </Button>
                <Button
                  className="font-semibold min-w-[160px]"
                  onClick={cloudflareGate.solicitar}
                  disabled={paying || cancelandoPedido || (monitoreandoPago && pagoEnviadoAWompi && !pagoRechazado)}
                >
                  {paying ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Procesando…
                    </>
                  ) : pagoRechazado ? (
                    <>
                      <CreditCard className="w-4 h-4 mr-2" /> Reintentar pago
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4 mr-2" /> Pagar pedido
                    </>
                  )}
                </Button>
              </div>

              {!pagoRechazado && (
                <div className="mt-4 flex justify-center">
                  <Button
                    type="button"
                    variant="link"
                    className="text-destructive hover:text-destructive/90 text-sm"
                    disabled={paying || cancelandoPedido}
                    onClick={() => void cancelarPedidoActivo()}
                  >
                    {cancelandoPedido ? (
                      <>
                        <Loader2 className="w-3 h-3 mr-2 animate-spin" /> Cancelando pedido…
                      </>
                    ) : (
                      'Cancelar pedido'
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeStep === 2 && pedidoConfirmado && (
          <Card className="w-full max-w-2xl shadow-xl border">
            <CardContent className="p-6 sm:p-10 flex justify-center">
              <CheckoutConfirmacionDetalle
                pedido={pedidoConfirmado}
                onSeguirComprando={() => {
                  clearCheckoutSessionCompleta();
                  navigate('/productos');
                }}
              />
            </CardContent>
          </Card>
        )}

        {activeStep === 2 && !pedidoConfirmado && (
          <Card className="w-full max-w-2xl shadow-xl border p-8 text-center text-muted-foreground">
            No hay datos del pedido. Si completaste un pago, revisa tu correo o contacta soporte.
            <Button className="mt-4" variant="outline" onClick={() => navigate('/productos')}>
              Ir a productos
            </Button>
          </Card>
        )}
      </div>
    </div>
  );

}
