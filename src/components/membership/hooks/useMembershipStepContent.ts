import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import carritoService from '@/app/services/carritoService';
import metodoPagoService, { type MetodoPagoPadre } from '@/app/services/metodoPagoService';
import type { CambiarCampoFormulario } from './membershipStepTipos';
import {
  beneficiosConIcono,
  formatearPrecio,
  formatearVencimiento,
  presentarMetodosPago,
  soloDigitos,
  type MetodoPagoPresentado,
} from './membershipStepUtils';

/** Parámetros del hook: lo que necesita para cargar métodos de pago y escribir en el formulario del contenedor. */
interface UseMembershipStepContentParams {
  step: number;
  token: string;
  contextoPago: 'MEMBRESIA' | 'PRODUCTO';
  carritoId?: string;
  handleFormChange: CambiarCampoFormulario;
  beneficiosPlan?: string[];
  nombreMembresia?: string;
  precioMembresia: number | null;
}

/**
 * Coordina el contenido de cada paso del pago: carga los métodos de pago del paso 2,
 * los presenta como tarjetas y expone los manejadores de cada campo (con su saneamiento),
 * de modo que el componente solo pinte JSX.
 */
export function useMembershipStepContent({
  step,
  token,
  contextoPago,
  carritoId,
  handleFormChange,
  beneficiosPlan,
  nombreMembresia,
  precioMembresia,
}: UseMembershipStepContentParams) {
  const [metodosPago, setMetodosPago] = useState<MetodoPagoPadre[]>([]);
  const [cargandoMetodosPago, setCargandoMetodosPago] = useState(true);
  const [errorMetodosPago, setErrorMetodosPago] = useState('');

  // Se muestra "cargando" y se limpia el error antes de cada consulta (paso, contexto, carrito o sesión).
  useAjustarAlCambiar([carritoId, contextoPago, step, token], () => {
    if (step !== 2) return;
    setCargandoMetodosPago(true);
    setErrorMetodosPago('');
  });

  useEffect(() => {
    if (step !== 2) return;
    let mounted = true;
    const consulta = contextoPago === 'PRODUCTO'
      ? carritoService.listarMetodosPagoProducto(carritoId || '')
      : metodoPagoService.listarPadresReferido(token);
    consulta
      .then((data) => {
        // El backend considera activo todo lo que no sea estado=false; aquí se aplica el mismo criterio.
        if (mounted) setMetodosPago(data.filter((metodo) => metodo.estado !== false));
      })
      .catch((error) => {
        console.error('Error cargando métodos de pago:', error);
        if (mounted) {
          setMetodosPago([]);
          setErrorMetodosPago('No se pudieron cargar los métodos de pago. Intenta nuevamente.');
        }
      })
      .finally(() => {
        if (mounted) setCargandoMetodosPago(false);
      });

    return () => {
      mounted = false;
    };
  }, [carritoId, contextoPago, step, token]);

  const paymentMethods = useMemo(() => presentarMetodosPago(metodosPago), [metodosPago]);

  /** Beneficios del plan con su icono (paso 1). */
  const beneficios = useMemo(() => beneficiosConIcono(beneficiosPlan), [beneficiosPlan]);
  /** Nombre del plan: usa el dinámico si viene, si no un genérico. */
  const nombrePlan = nombreMembresia || 'Membresía Premium';
  /** Precio formateado para mostrar (null si no hay precio disponible). */
  const precioFormateado = formatearPrecio(precioMembresia);

  /** Manejador de un campo de texto de `paymentInfo` con saneamiento opcional. */
  const campoPago = useCallback(
    (campo: string, sanear?: (valor: string) => string) => (e: ChangeEvent<HTMLInputElement>) => {
      handleFormChange('paymentInfo', campo, sanear ? sanear(e.target.value) : e.target.value);
    },
    [handleFormChange],
  );

  /** Manejador de un selector de `paymentInfo` que guarda el valor tal cual. */
  const selectorPago = useCallback(
    (campo: string) => (valor: string) => handleFormChange('paymentInfo', campo, valor),
    [handleFormChange],
  );

  return {
    cargandoMetodosPago,
    errorMetodosPago,
    paymentMethods,
    beneficios,
    nombrePlan,
    precioFormateado,
    /** Paso 0: correo. */
    cambiarEmail: (e: ChangeEvent<HTMLInputElement>) => handleFormChange('personalInfo', 'email', e.target.value),
    /** Paso 2: elige el método y guarda su código y etiqueta parametrizados. */
    seleccionarMetodo: (method: MetodoPagoPresentado) => {
      handleFormChange('paymentInfo', 'paymentMethod', method.id);
      handleFormChange('paymentInfo', 'metodoPagoCodigo', method.metodoPagoCodigo);
      handleFormChange('paymentInfo', 'metodoPagoEtiqueta', method.metodoPagoEtiqueta);
    },
    cambiarNequiPhone: campoPago('nequiPhone', (v) => soloDigitos(v, 10)),
    /** Tarjeta de débito no admite cuotas: se fija en 1. */
    cambiarTipoTarjeta: (valor: string) => {
      handleFormChange('paymentInfo', 'cardType', valor);
      if (valor === 'debit') handleFormChange('paymentInfo', 'installments', 1);
    },
    cambiarCuotas: (valor: string) => handleFormChange('paymentInfo', 'installments', parseInt(valor, 10)),
    cambiarNumeroTarjeta: campoPago('cardNumber', (v) => soloDigitos(v, 16)),
    cambiarNombreTarjeta: campoPago('cardName', (v) => v.toUpperCase()),
    cambiarVencimiento: campoPago('expiryDate', formatearVencimiento),
    cambiarCvv: campoPago('cvv', (v) => soloDigitos(v, 4)),
    cambiarPseTipoPersona: selectorPago('pseUserType'),
    cambiarPseTipoDocumento: selectorPago('pseLegalIdType'),
    cambiarPseDocumento: campoPago('pseLegalId', (v) => soloDigitos(v)),
    cambiarPseBanco: selectorPago('pseFinancialInstitution'),
    cambiarNombreCompleto: campoPago('fullName'),
    cambiarTelefono: campoPago('phoneNumber', (v) => soloDigitos(v, 10)),
  };
}
