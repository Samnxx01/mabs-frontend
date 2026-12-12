import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import FormField from '@/components/common/FormField';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Mail, CheckCircle2, Sparkles, CreditCard, Smartphone, Building2, Shield, QrCode } from 'lucide-react';
import type { MembershipStepContentProps } from './hooks/membershipStepTipos';
import { BANCOS_PSE, CUOTAS_DISPONIBLES } from './hooks/membershipStepUtils';
import { useMembershipStepContent } from './hooks/useMembershipStepContent';

/** Contenido de cada paso del pago de membresía/compra. Solo presentación: la lógica vive en `useMembershipStepContent`. */
export default function MembershipStepContent({
  step,
  formData,
  handleFormChange,
  MEMBERSHIP_PRICE,
  EMAIL_READ_ONLY = false,
  MEMBERSHIP_NOMBRE,
  BENEFICIOS_PLAN,
  TIPO_PAGO,
  METODO_PAGO_CODIGO,
  MONEDA = 'COP',
  BENEFICIOS_PAGO = [],
  token,
  contextoPago = 'MEMBRESIA',
  carritoId,
}: MembershipStepContentProps): React.ReactElement | null {
  const vm = useMembershipStepContent({
    step,
    token,
    contextoPago,
    carritoId,
    handleFormChange,
    beneficiosPlan: BENEFICIOS_PLAN,
    nombreMembresia: MEMBERSHIP_NOMBRE,
    precioMembresia: MEMBERSHIP_PRICE,
  });
  const { paymentMethods, beneficios, nombrePlan } = vm;
  const pago = formData.paymentInfo;

  switch (step) {
    // Step 0: Email 
    case 0:
      return (
        <div className="space-y-6">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
              <Mail className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">
              ¿Cuál es tu correo electrónico?
            </h3>
            <p className="text-sm text-muted-foreground">
              Lo usaremos para enviarte la confirmación y acceso a tu cuenta
            </p>
          </div>

          <FormField
            id="email"
            label="Correo Electrónico"
            type="email"
            required
            readOnly={EMAIL_READ_ONLY}
            value={formData.personalInfo.email}
            onChange={vm.cambiarEmail}
            placeholder="ejemplo@email.com"
          />
          {EMAIL_READ_ONLY && <p className="text-sm text-muted-foreground">El correo está vinculado a esta compra y no se puede modificar.</p>}
          {!EMAIL_READ_ONLY && <p className="text-sm text-muted-foreground">Puedes usar el correo de tu sesión o escribir otro para esta membresía.</p>}
        </div>
      );

    // Step 1: Resumen
    case 1:
      return (
        <div className="space-y-6">
          {/* Hero */}
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 mb-4">
              <Sparkles className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-2xl font-bold text-foreground mb-2">{nombrePlan}</h3>
            <p className="text-muted-foreground">Revisa los detalles antes de continuar</p>
          </div>

          {/* Beneficios */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            {beneficios.map((benefit, index) => (
              <div
                key={index}
                className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/40"
              >
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <benefit.icon className="w-4 h-4 text-primary" />
                </div>
                <span className="text-sm text-foreground">{benefit.text}</span>
              </div>
            ))}
          </div>

          {/* Card resumen */}
          <Card className="border-2 border-primary/20 overflow-hidden">
            <div className="bg-gradient-to-r from-primary/5 to-transparent p-4 border-b border-border/40">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Email:</span>
                </div>
                <span className="text-sm font-medium text-foreground">
                  {formData.personalInfo.email}
                </span>
              </div>
            </div>

            <div className="p-6">
              <div className="flex items-center justify-between mb-2">
                {/* Nombre dinámico del plan seleccionado */}
                <span className="text-muted-foreground">{nombrePlan}</span>
                <div className="text-right text-sm text-muted-foreground">
                  {TIPO_PAGO && <div>{TIPO_PAGO}</div>}
                  {METODO_PAGO_CODIGO && (
                    <div className="text-xs">Método: {METODO_PAGO_CODIGO}</div>
                  )}
                </div>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold text-foreground">Total a pagar:</span>
                <div className="text-right">
                  {vm.precioFormateado != null ? (
                    <>
                      <div className="text-3xl font-bold text-primary">
                        ${vm.precioFormateado}
                      </div>
                      <div className="text-xs text-muted-foreground">{MONEDA}</div>
                    </>
                  ) : (
                    <div className="text-sm text-muted-foreground italic">No disponible</div>
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* Textos parametrizados del flujo de pago */}
          {BENEFICIOS_PAGO.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground pt-4">
              {BENEFICIOS_PAGO.map((beneficio, index) => (
                <div key={`${beneficio.texto}-${index}`} className="flex items-center gap-1">
                  {beneficio.icono && <span aria-hidden="true">{beneficio.icono}</span>}
                  <span>{beneficio.texto}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      );

    // Step 2: Pago
    case 2:
      return (
        <div className="space-y-6">
          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
              <CreditCard className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-2">
              Selecciona tu método de pago
            </h3>
            <p className="text-sm text-muted-foreground">
              Todas las transacciones son 100% seguras
            </p>
          </div>

          {/* Cards de métodos */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {paymentMethods.map((method) => (
              <button
                key={method.id}
                onClick={() => vm.seleccionarMetodo(method)}
                className={`
                  relative p-4 rounded-xl border-2 transition-all duration-200
                  hover:scale-105 hover:shadow-md
                  ${pago.paymentMethod === method.id
                    ? 'border-primary bg-primary/5'
                    : 'border-border/40 hover:border-primary/50'
                  }
                `}
              >
                <div className={`absolute inset-0 rounded-xl bg-gradient-to-br ${method.color} opacity-50`} />
                <div className="relative">
                  <div className="flex flex-col items-center gap-2">
                    <method.icon className={`w-8 h-8 ${pago.paymentMethod === method.id
                      ? 'text-primary'
                      : 'text-muted-foreground'
                      }`} />
                    <div className="text-center">
                      <div className="font-semibold text-sm line-clamp-1" title={method.name}>{method.name}</div>
                      <div className="text-xs text-muted-foreground line-clamp-2" title={method.description}>{method.description}</div>
                    </div>
                    {pago.paymentMethod === method.id && (
                      <CheckCircle2 className="absolute -top-2 -right-2 w-5 h-5 text-primary" />
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
          {vm.cargandoMetodosPago ? (
            <Precarga variante="seccion" mensaje="Cargando métodos de pago" />
          ) : vm.errorMetodosPago ? (
            <p role="alert" className="py-4 text-center text-sm text-destructive">{vm.errorMetodosPago}</p>
          ) : paymentMethods.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No hay métodos de pago disponibles por el momento.
            </p>
          ) : null}

          {/* Formularios dinámicos por método */}
          {pago.paymentMethod && (
            <Card className="p-6 animate-in fade-in-50 slide-in-from-bottom-4 duration-300">

              {/* ── Nequi ── */}
              {pago.paymentMethod === 'nequi' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Smartphone className="w-5 h-5 text-primary" />
                    <h4 className="font-semibold">Datos de Nequi</h4>
                  </div>
                  <FormField
                    id="nequiPhone"
                    label="Número de teléfono Nequi"
                    type="tel"
                    required
                    value={pago.nequiPhone || ''}
                    onChange={vm.cambiarNequiPhone}
                    placeholder="3001234567"
                  />
                  <div className="flex items-start gap-2 p-3 bg-accent/10 border border-accent/25 rounded-lg">
                    <Shield className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-muted-foreground">
                      Recibirás una notificación en tu app de Nequi para aprobar el pago de forma segura.
                    </p>
                  </div>
                </div>
              )}

              {/* Tarjeta */}
              {pago.paymentMethod === 'card' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-4">
                    <CreditCard className="w-5 h-5 text-primary" />
                    <h4 className="font-semibold">Datos de la tarjeta</h4>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="cardType">Tipo de tarjeta *</Label>
                      <Select value={pago.cardType || ''} onValueChange={vm.cambiarTipoTarjeta}>
                        <SelectTrigger id="cardType"><SelectValue placeholder="Selecciona" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="credit">💳 Crédito</SelectItem>
                          <SelectItem value="debit">🏦 Débito</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {pago.cardType === 'credit' && (
                      <div className="space-y-2">
                        <Label htmlFor="installments">Cuotas *</Label>
                        <Select
                          value={(pago.installments || 1).toString()}
                          onValueChange={vm.cambiarCuotas}
                        >
                          <SelectTrigger id="installments"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {CUOTAS_DISPONIBLES.map(num => (
                              <SelectItem key={num} value={num.toString()}>
                                {num} {num === 1 ? 'cuota' : 'cuotas'}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>

                  <FormField
                    id="cardNumber" label="Número de tarjeta" type="text" required
                    value={pago.cardNumber || ''}
                    onChange={vm.cambiarNumeroTarjeta}
                    placeholder="•••• •••• •••• ••••"
                  />
                  <FormField
                    id="cardName" label="Nombre en la tarjeta" type="text" required
                    value={pago.cardName || ''}
                    onChange={vm.cambiarNombreTarjeta}
                    placeholder="JUAN PEREZ"
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      id="expiryDate" label="Vencimiento" type="text" required
                      value={pago.expiryDate || ''}
                      onChange={vm.cambiarVencimiento}
                      placeholder="MM/AA"
                    />
                    <FormField
                      id="cvv" label="CVV" type="text" required
                      value={pago.cvv || ''}
                      onChange={vm.cambiarCvv}
                      placeholder="•••"
                    />
                  </div>
                </div>
              )}

              {/* QR */}
              {pago.paymentMethod === 'qr' && (
                <div className="space-y-4 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <QrCode className="w-6 h-6 text-primary" />
                    <h4 className="font-semibold">Pago con QR</h4>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Pulsa “Pagar pedido” para generar un QR único con el valor exacto de la compra.
                  </p>
                  <div className="flex items-start gap-2 p-3 text-left bg-primary/5 border border-primary/20 rounded-lg">
                    <Shield className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-muted-foreground">
                      Escanéalo desde una aplicación compatible. La confirmación se verificará automáticamente con Wompi.
                    </p>
                  </div>
                </div>
              )}
              {/* PSE */}
              {pago.paymentMethod === 'pse' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Building2 className="w-5 h-5 text-primary" />
                    <h4 className="font-semibold">Datos para PSE</h4>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="pseUserType">Tipo de persona *</Label>
                      <Select value={pago.pseUserType || ''} onValueChange={vm.cambiarPseTipoPersona}>
                        <SelectTrigger id="pseUserType"><SelectValue placeholder="Selecciona" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="0">👤 Natural</SelectItem>
                          <SelectItem value="1">🏢 Jurídica</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="pseLegalIdType">Tipo de documento *</Label>
                      <Select value={pago.pseLegalIdType || ''} onValueChange={vm.cambiarPseTipoDocumento}>
                        <SelectTrigger id="pseLegalIdType"><SelectValue placeholder="Selecciona" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="CC">CC - Cédula</SelectItem>
                          <SelectItem value="CE">CE - Extranjería</SelectItem>
                          <SelectItem value="NIT">NIT</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <FormField
                    id="pseLegalId" label="Número de documento" type="text" required
                    value={pago.pseLegalId || ''}
                    onChange={vm.cambiarPseDocumento}
                    placeholder="1099888777"
                  />

                  <div className="space-y-2">
                    <Label htmlFor="pseFinancialInstitution">Banco *</Label>
                    <Select value={pago.pseFinancialInstitution || ''} onValueChange={vm.cambiarPseBanco}>
                      <SelectTrigger id="pseFinancialInstitution"><SelectValue placeholder="Selecciona tu banco" /></SelectTrigger>
                      <SelectContent>
                        {BANCOS_PSE.map((banco) => (
                          <SelectItem key={banco.codigo} value={banco.codigo}>{banco.nombre}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="border-t border-border/40 pt-4 mt-6">
                    <h5 className="font-medium mb-4 text-sm">Información de contacto</h5>
                    <div className="space-y-4">
                      <FormField
                        id="pseFullName" label="Nombre completo" type="text" required
                        value={pago.fullName || ''}
                        onChange={vm.cambiarNombreCompleto}
                        placeholder="Juan Pérez"
                      />
                      <FormField
                        id="psePhoneNumber" label="Teléfono" type="tel" required
                        value={pago.phoneNumber || ''}
                        onChange={vm.cambiarTelefono}
                        placeholder="3001234567"
                      />
                    </div>
                  </div>

                  <div className="flex items-start gap-2 p-3 bg-secondary/15 border border-secondary/30 rounded-lg mt-4">
                    <Shield className="w-5 h-5 text-secondary-foreground flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-muted-foreground">
                      Serás redirigido a la plataforma de tu banco para completar el pago de forma segura.
                    </p>
                  </div>
                </div>
              )}
            </Card>
          )}
        </div>
      );

    default:
      return null;
  }
}
