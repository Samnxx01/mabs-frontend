/**
 * Colores e iconos del catálogo. El registro guarda solo el NOMBRE del tono o del icono; los colores salen de las
 * variables CSS de la paleta parametrizada, cada fondo con su color de texto legible (`-foreground`).
 * Las clases van completas porque Tailwind no genera clases armadas dinámicamente.
 */
import { createElement, type ElementType, type ReactElement } from 'react';
import {
  BarChart3, Bell, BookOpen, Boxes, Briefcase, Building2, CreditCard, Database, FileText, Globe, KeyRound, Layers,
  Link2, List, Lock, Mail, Network, Package, Palette, Receipt, Route, Server, Settings2, Shield, ShoppingCart, Tags,
  Truck, Users, Wallet, Zap,
} from 'lucide-react';
import type { TonoPaleta } from '../../parametrizacionCatologTenantDatos';

export const CLASES_TONO: Record<TonoPaleta, string> = {
  primary: 'bg-primary text-primary-foreground',
  secondary: 'bg-secondary text-secondary-foreground',
  accent: 'bg-accent text-accent-foreground',
  button: 'bg-button text-button-foreground',
  destructive: 'bg-destructive text-destructive-foreground',
  success: 'bg-success text-success-foreground',
  warning: 'bg-warning text-warning-foreground',
  info: 'bg-info text-info-foreground',
  muted: 'bg-muted text-muted-foreground',
};

export const TONOS = Object.keys(CLASES_TONO) as TonoPaleta[];

export const claseTono = (tono?: string): string => CLASES_TONO[tono as TonoPaleta] ?? CLASES_TONO.muted;

export const ICONOS: Record<string, ElementType> = {
  Layers, Network, Building2, Users, Briefcase, Shield, Route, Globe, Lock, BarChart3, Bell, BookOpen, Boxes,
  CreditCard, Database, FileText, KeyRound, Link2, List, Mail, Package, Palette, Receipt, Server, Settings2,
  ShoppingCart, Tags, Truck, Wallet, Zap,
};

export const iconoDe = (nombre?: string): ElementType => ICONOS[nombre ?? ''] ?? Layers;

/**
 * Dibuja el icono del catálogo por su nombre. Resuelve el componente dentro de un componente de módulo
 * (con `createElement`) para no crear componentes durante el render de quien lo usa.
 */
export const IconoCatalogo = ({ nombre, className }: { nombre?: string; className?: string }): ReactElement =>
  createElement(iconoDe(nombre), { className });
