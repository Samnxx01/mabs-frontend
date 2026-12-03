import React, { useRef } from 'react';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { useLocation } from 'react-router-dom';
import { cargarYAplicarPaletaActiva } from '@/app/services/branding/aplicacionBranding';
import { useSessionToken } from '@/app/hooks/branding/useSessionToken';
import { useBrandingPorRuta, usePaletaPorSocket } from '@/app/hooks/branding/useBrandingEnVivo';

interface BrandingProviderProps {
  children: React.ReactNode;
}

export default function BrandingProvider({ children }: BrandingProviderProps): React.ReactElement {
  const location = useLocation();
  const token = useSessionToken();
  const appliedVarsRef = useRef<Set<string>>(new Set());

  // Visitantes sin sesión: el canal público avisa del cambio y se vuelve a pedir la paleta en silencio.
  useContenidoPublicoEnVivo('colores-app', () => { void cargarYAplicarPaletaActiva(); });

  usePaletaPorSocket();
  useBrandingPorRuta(location.pathname, token, appliedVarsRef);

  return <>{children}</>;
}