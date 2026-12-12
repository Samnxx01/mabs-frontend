import { CreditCard, Smartphone, Building2, QrCode, Shield, Zap, Gift, TrendingUp } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { membershipBenefits } from '@/app/utils/membershipBenefits';
import type { MetodoPagoPadre } from '@/app/services/metodoPagoService';

/** Tipos de método de pago que el formulario sabe presentar. */
export type TipoMetodoPago = 'nequi' | 'card' | 'pse' | 'qr';

/** Método de pago listo para pintar como tarjeta seleccionable. */
export interface MetodoPagoPresentado {
  id: TipoMetodoPago;
  label: string;
  defaultDescription: string;
  icon: LucideIcon;
  color: string;
  name: string;
  description: string;
  metodoPagoCodigo: string;
  metodoPagoEtiqueta: string;
  configured: boolean;
}

/** Beneficio del plan con su icono. */
export interface BeneficioPlan {
  icon: LucideIcon;
  text: string;
}

const PRESENTACION_POR_TIPO: Record<TipoMetodoPago, Pick<MetodoPagoPresentado, 'id' | 'label' | 'defaultDescription' | 'icon' | 'color'>> = {
  nequi: {
    id: 'nequi',
    label: 'Nequi',
    defaultDescription: 'Paga desde tu cuenta Nequi',
    icon: Smartphone,
    color: 'from-primary/15 to-accent/10',
  },
  card: {
    id: 'card',
    label: 'Tarjetas',
    defaultDescription: 'Crédito o débito por Wompi',
    icon: CreditCard,
    color: 'from-accent/15 to-secondary/10',
  },
  pse: {
    id: 'pse',
    label: 'PSE',
    defaultDescription: 'Transferencia desde tu banco',
    icon: Building2,
    color: 'from-secondary/15 to-primary/10',
  },
  qr: {
    id: 'qr',
    label: 'QR',
    defaultDescription: 'Escanea y paga desde una app compatible',
    icon: QrCode,
    color: 'from-primary/15 to-secondary/10',
  },
};

/** Orden en que se ofrecen los métodos de pago. */
const ORDEN_VISUALIZACION: TipoMetodoPago[] = ['nequi', 'card', 'pse', 'qr'];

/** Cuotas ofrecidas para tarjeta de crédito. */
export const CUOTAS_DISPONIBLES = [1, 2, 3, 6, 12] as const;

/** Bancos de PSE: código de institución financiera de Wompi y nombre visible. */
export const BANCOS_PSE: ReadonlyArray<{ codigo: string; nombre: string }> = [
  { codigo: '1007', nombre: 'Bancolombia' },
  { codigo: '1013', nombre: 'BBVA' },
  { codigo: '1063', nombre: 'Davivienda' },
  { codigo: '1023', nombre: 'Occidente' },
  { codigo: '1002', nombre: 'Popular' },
  { codigo: '1019', nombre: 'Colpatria' },
  { codigo: '1060', nombre: 'Caja Social' },
  { codigo: '1040', nombre: 'AV Villas' },
  { codigo: '1032', nombre: 'Falabella' },
  { codigo: '1507', nombre: 'Nequi' },
  { codigo: '1551', nombre: 'Daviplata' },
  { codigo: '1009', nombre: 'Lulo Bank' },
];

/** Conserva solo dígitos y recorta al máximo indicado (sin máximo si se omite). */
export const soloDigitos = (valor: string, maximo?: number): string => {
  const digitos = valor.replace(/[^0-9]/g, '');
  return maximo === undefined ? digitos : digitos.slice(0, maximo);
};

/** Formatea el vencimiento de tarjeta como MM/AA mientras se escribe. */
export const formatearVencimiento = (valor: string): string => {
  let v = soloDigitos(valor);
  if (v.length >= 2) v = v.slice(0, 2) + '/' + v.slice(2, 4);
  return v;
};

/**
 * Detecta el tipo real del método a partir de lo que escribió el admin
 * (p. ej. "PAGOS_WOMPI") o de lo que trae el catálogo; devuelve null si no coincide con ninguno.
 */
export const detectarTipoMetodo = (method: MetodoPagoPadre): TipoMetodoPago | null => {
  const code = [method.codigo, method.catalogoMetodoCodigo, method.nombreMetodoPago]
    .map((valor) => String(valor || '').trim().toUpperCase())
    .join(' ');
  if (code.includes('QR')) return 'qr';
  if (code.includes('PSE')) return 'pse';
  if (code.includes('NEQUI')) return 'nequi';
  if (code.includes('TARJET') || code.includes('CARD') || code.includes('CREDIT') || code.includes('DEBIT')) return 'card';
  return null;
};

/**
 * Convierte los métodos parametrizados en tarjetas seleccionables.
 * Solo se listan los tipos parametrizados y activos; sin parametrización no se
 * ofrece ningún medio de Wompi (membresía ni productos).
 */
export const presentarMetodosPago = (metodosPago: MetodoPagoPadre[]): MetodoPagoPresentado[] => {
  const porTipo = new Map<TipoMetodoPago, MetodoPagoPadre>();
  metodosPago.forEach((method) => {
    const tipo = detectarTipoMetodo(method);
    if (tipo && !porTipo.has(tipo)) porTipo.set(tipo, method);
  });

  return ORDEN_VISUALIZACION.filter((tipo) => porTipo.has(tipo)).map((tipo) => {
    const method = porTipo.get(tipo);
    const presentation = PRESENTACION_POR_TIPO[tipo];
    return {
      ...presentation,
      // Wompi define la etiqueta comercial; la parametrización solo enriquece
      // la descripción y nunca reemplaza el label por una razón social extensa.
      name: presentation.label,
      description: method?.descripcion || presentation.defaultDescription,
      metodoPagoCodigo: method?.codigo || presentation.id.toUpperCase(),
      metodoPagoEtiqueta: method?.nombreMetodoPago || presentation.label,
      configured: Boolean(method),
    };
  });
};

const ICONOS_BENEFICIO: LucideIcon[] = [Gift, TrendingUp, Zap, Shield];

/** Beneficios del plan con icono por posición. */
export const beneficiosConIcono = (beneficiosPlan: unknown): BeneficioPlan[] =>
  membershipBenefits(beneficiosPlan).map((text, index) => ({ icon: ICONOS_BENEFICIO[index], text }));

/** Precio con separador de miles de es-CO, o null si no hay precio. */
export const formatearPrecio = (precio: number | null): string | null =>
  precio != null ? precio.toLocaleString('es-CO') : null;
