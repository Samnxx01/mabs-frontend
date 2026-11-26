import Precarga from '@/app/presentation/components/common/Precarga';
import ModalResultado from '@/app/presentation/components/membership/ModalResultadoPagoMembresia';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React from 'react';
import MembershipStepContent from '@/components/membership/MembershipStepContent';
import CloudflareVerificacionModal, { CloudflareEstadoBadge } from '@/app/presentation/components/common/CloudflareVerificacionModal';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Loader2, ArrowRight, ArrowLeft, CreditCard, Sparkles, XCircle } from 'lucide-react';
import { useMembershipPayment } from './hooks/useMembershipPayment';
import { steps } from './hooks/membershipPaymentTipos';
export type { ResultadoPago } from './hooks/membershipPaymentTipos';

/**
 * Capas y carga:
 * - Carga: lazy desde router/MembershipRoutes (ruta de pago de membresia); MembershipRoutes tambien es lazy.
 * - Componente -> hook (pages/membresia/hooks/useMembershipPayment.ts -> hooks/useMembershipPaymentForm.ts) -> services (membershipPaymentService, brandingWidget, wompiTokenizacionService).
 * - Excepcion a las capas: useMembershipPaymentForm envia la compra con el cliente HTTP directamente (POST .../crear/{crearmembresia|mi-membresia}/{token}), sin service.
 * - Al montar: resuelve el enlace corto, pide el texto de beneficios y, con token completo, los planes. Los metodos de pago los pide el contenido del paso.
 * - Por accion: pagar, cancelar enlace, refrescar estado. Sondeo: GET consultar/estado con espera creciente (5 a 30 s, maximo 60) mientras el pago siga pendiente; ademas el modal escucha avisos de pagos en tiempo real.
 * - Cache: NO EXISTE.
 */
export default function MembershipPayment(): React.ReactElement {
  const {
    navigate,
    compraConSesion,
    correoSesion,
    token,
    isResolvingShortLink,
    handleCancelarPago,
    handleRefresh,
    cloudflareGate,
    isLastStep,
    handleSelectPlan,
    shortLinkState,
    planes,
    planSeleccionado,
    loadingPrice,
    tokenValidationError,
    cancelDialogAbierto,
    setCancelDialogAbierto,
    cancelando,
    pagoCancelado,
    resultado,
    setResultado,
    isRefreshing,
    beneficiosPago,
    setPollingActive,
    cargandoSesion,
    activeStep,
    loading,
    formData,
    handleFormChange,
    handleNext,
    handleBack,
    qrPago,
    captcha,
  } = useMembershipPayment();

  // Sección de selección de membresía (solo visible en step 1)
  const SelectorMembresia = () => {
    if (loadingPrice) {
      return (
        <div className="flex justify-center items-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      );
    }

    if (tokenValidationError) {
      return (
        <div role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-center">
          <p className="text-sm font-semibold text-destructive">No pudimos validar tu enlace de inscripción</p>
          <p className="mt-1 text-sm text-destructive/90">{tokenValidationError}</p>
          <p className="mt-2 text-xs text-muted-foreground">Solicita un enlace nuevo al usuario que te invitó.</p>
        </div>
      );
    }

    if (planes.length === 0) {
      return (
        <div role="alert" className="rounded-lg border border-warning/50 bg-warning/10 px-4 py-3 text-center">
          <p className="text-sm font-medium text-foreground">No hay planes de membresía disponibles en este momento.</p>
        </div>
      );
    }

    return (
      <div className="mb-6">
        {planes.length > 1 ? (
          // Más de un plan: mostrar select
          <div className="space-y-2">
            <Label className="text-sm font-medium">Selecciona tu plan</Label>
            <Select
              value={planSeleccionado?.id ?? ''}
              onValueChange={handleSelectPlan}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Elige un plan..." />
              </SelectTrigger>
              <SelectContent>
                {planes.map(plan => (
                  <SelectItem key={plan.id} value={plan.id}>
                    {plan.nombreMembresia} — {new Intl.NumberFormat('es-CO', {
                      style: 'currency', currency: plan.moneda ?? 'COP',
                      minimumFractionDigits: 0,
                    }).format(plan.precioMembresia)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          // Un solo plan: solo mostrar el nombre sin select
          <div className="flex items-center justify-between px-4 py-3 rounded-lg bg-primary/5 border border-primary/20">
            <span className="text-sm font-semibold text-foreground">
              {planes[0].nombreMembresia}
            </span>
            <span className="text-xs text-muted-foreground">
              {planes[0].tipoPagos}
            </span>
          </div>
        )}
      </div>
    );
  };


  if (isResolvingShortLink) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <Precarga variante="seccion" mensaje="Cargando enlace de atribución" />
      </div>
    );
  }

  if (pagoCancelado) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background px-4 text-center">
        <XCircle className="h-10 w-10 text-muted-foreground" aria-hidden />
        <p className="text-base font-medium text-foreground">Cancelaste el pago de la membresía</p>
        <p className="text-sm text-muted-foreground max-w-md">
          Este enlace ya no es válido. Si quieres inscribirte, solicita un enlace nuevo a quien te invitó.
        </p>
        <Button onClick={() => navigate('/public/render/home')}>Ir al inicio</Button>
      </div>
    );
  }

  if (shortLinkState === 'error' && !token?.trim()) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background px-4 text-center">
        <p className="text-base font-medium text-foreground">
          No pudimos validar tu enlace de referido
        </p>
        <p className="text-sm text-muted-foreground max-w-md">
          El código puede estar vencido o no corresponde al flujo de membresía.
          Solicita un enlace nuevo desde el panel de referidos.
        </p>
        <Button onClick={() => navigate('/public/render/home')}>
          Ir al inicio
        </Button>
      </div>
    );
  }

  return (
    <>
      {/* Modal post-pago */}
      {resultado && (
        <ModalResultado
          resultado={resultado}
          onClose={() => {
            setPollingActive(false);
            setResultado(null);
          }}
          onIrAMabs={() => navigate('/public/render/home')}
          onRefresh={handleRefresh}
          isRefreshing={isRefreshing}
        />
      )}

      <div className="min-h-0 max-h-[100dvh] overflow-y-auto overscroll-y-contain sm:min-h-screen sm:max-h-none sm:overflow-visible bg-gradient-to-br from-background via-background to-muted/20 py-8 sm:py-12 px-4">
        <div className="w-full min-w-0 max-w-3xl mx-auto">

          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-4">
              <Sparkles className="w-4 h-4" />
              <span className="text-sm font-semibold">Membresía Premium</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
              Activa tu Membresía
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base">
              Solo {steps.length} pasos para desbloquear todos los beneficios
            </p>
          </div>

          {/* Stepper */}
          <div className="mb-8">
            <div className="flex items-center justify-between max-w-md mx-auto">
              {steps.map((step, index) => (
                <React.Fragment key={step.title}>
                  <div className="flex flex-col items-center gap-2">
                    <div className={`
                      w-12 h-12 rounded-full flex items-center justify-center text-xl
                      transition-all duration-300 border-2
                      ${index === activeStep
                        ? 'bg-button border-button text-button-foreground scale-110 shadow-lg'
                        : index < activeStep
                          ? 'bg-button/20 border-button text-button-foreground'
                          : 'bg-muted border-muted-foreground/20 text-muted-foreground'
                      }
                    `}>
                      {index < activeStep ? '✓' : step.icon}
                    </div>
                    <span className={`text-xs font-medium transition-colors ${index === activeStep ? 'text-foreground' : 'text-muted-foreground'
                      }`}>
                      {step.title}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`
                      flex-1 h-0.5 mx-2 transition-colors duration-300
                      ${index < activeStep ? 'bg-button' : 'bg-muted-foreground/20'}
                    `} />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Content Card */}
          <Card className="shadow-lg border-0 overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-primary/5 via-primary/3 to-transparent border-b border-border/40 pb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <span className="text-2xl">{steps[activeStep].icon}</span>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">
                    Paso {activeStep + 1} de {steps.length}
                  </p>
                  <h2 className="text-xl font-semibold text-foreground">
                    {steps[activeStep].title}
                  </h2>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-6 sm:p-8">
              {/* Enlace vencido o inválido: se informa desde el primer paso y no se deja avanzar (el paso 1 ya
                muestra este mismo aviso dentro del selector de plan). */}
              {tokenValidationError && activeStep !== 1 && (
                <div role="alert" className="mb-6 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-center">
                  <p className="text-sm font-semibold text-destructive">No pudimos validar tu enlace de inscripción</p>
                  <p className="mt-1 text-sm text-destructive/90">{tokenValidationError}</p>
                  <p className="mt-2 text-xs text-muted-foreground">Solicita un enlace nuevo al usuario que te invitó.</p>
                </div>
              )}
              <div className="mb-8">
                {/* En el step 1 (Resumen) renderizar el selector de plan
                  encima del contenido — el precio en MembershipStepContent
                  ya reacciona al planSeleccionado?.precioMembresia */}
                {activeStep === 1 && <SelectorMembresia />}

                {activeStep === 1 && loadingPrice ? null : (
                  <MembershipStepContent
                    step={activeStep}
                    formData={formData as any}
                    handleFormChange={handleFormChange}
                    EMAIL_READ_ONLY={compraConSesion || planSeleccionado?.esRenovacion}
                    MEMBERSHIP_PRICE={planSeleccionado?.precioMembresia ?? null}
                    MEMBERSHIP_NOMBRE={planSeleccionado?.nombreMembresia}
                    BENEFICIOS_PLAN={planSeleccionado?.beneficios}
                    TIPO_PAGO={planSeleccionado?.tipoPagos}
                    METODO_PAGO_CODIGO={planSeleccionado?.metodoPagoCodigo}
                    MONEDA={planSeleccionado?.moneda}
                    BENEFICIOS_PAGO={beneficiosPago}
                    token={token || ''}
                  />
                )}
              </div>

              {activeStep === 2 && formData.paymentInfo.paymentMethod === 'qr' && qrPago?.image && (
                  <div className="rounded-xl border border-primary/25 bg-background p-5 text-center">
                    <p className="font-semibold">Escanea el QR para pagar</p>
                    <ImagenDinamica
                      src={qrPago.image.startsWith('data:') ? qrPago.image : `data:image/svg+xml;base64,${qrPago.image}`}
                      alt="Código QR de pago Wompi"
                      className="mx-auto mt-4 h-64 w-64 max-w-full rounded-lg bg-white p-3"
                    />
                    <p className="mt-3 text-xs text-muted-foreground">La confirmación se actualizará automáticamente.</p>
                  </div>
                )}

              {/* Navegación */}
              {isLastStep && (
                <>
                  <CloudflareEstadoBadge captcha={captcha} />
                  <CloudflareVerificacionModal
                    open={cloudflareGate.abierto}
                    onOpenChange={cloudflareGate.onOpenChange}
                    captcha={captcha}
                    contexto="el pago de tu membresía"
                  />
                </>
              )}
              <div className="flex flex-col items-stretch gap-3 pt-6 border-t border-border/40 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                {activeStep !== 0 ? (
                  <Button
                    variant="ghost"
                    onClick={handleBack}
                    disabled={loading || cancelando}
                    className="gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Anterior
                  </Button>
                 ) : <div className="hidden sm:block" />}

                {/* Cancelar el pago: invalida el enlace (hay que generar uno nuevo). Solo con enlace vigente. */}
                {token?.trim() && !tokenValidationError && (
                  <AlertDialog open={cancelDialogAbierto} onOpenChange={setCancelDialogAbierto}>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setCancelDialogAbierto(true)}
                      disabled={loading || cancelando}
                      className="h-auto min-h-10 whitespace-normal gap-2 text-muted-foreground hover:text-destructive"
                    >
                      <XCircle className="w-4 h-4" />
                      Cancelar pago de membresía
                    </Button>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>¿Cancelar el pago de la membresía?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Este enlace de inscripción quedará invalidado y no podrás reutilizarlo: para
                          inscribirte tendrás que solicitar un enlace nuevo a quien te invitó.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={cancelando}>Volver al pago</AlertDialogCancel>
                        <AlertDialogAction
                          disabled={cancelando}
                          onClick={(event) => {
                            // Evita que Radix cierre el diálogo antes de terminar la petición.
                            event.preventDefault();
                            void handleCancelarPago();
                          }}
                        >
                          {cancelando ? 'Cancelando…' : 'Sí, cancelar pago'}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}

                <Button
                  onClick={isLastStep ? cloudflareGate.solicitar : handleNext}
                  disabled={
                    loading
                    || cargandoSesion
                    || (compraConSesion && !correoSesion)
                    // La validez del enlace se comprueba al abrir la pantalla: hasta que termina, o si falló
                    // (vencido/inválido), no se puede continuar ni siquiera desde el paso del correo.
                    || loadingPrice
                    || Boolean(tokenValidationError)
                    || (activeStep >= 1 && !token?.trim())
                  }
                  size="lg"
                  className="gap-2 min-w-[160px] font-semibold"
                >
                  {loading ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Procesando...</>
                  ) : isLastStep ? (
                    <><CreditCard className="w-4 h-4" /> Pagar Membresía</>
                  ) : (
                    <>Continuar <ArrowRight className="w-4 h-4" /></>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
    </>
  );

}
