import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '@/app/providers/AuthProvider';
import { resolverAccesoUnirmePipelineA } from '@/app/services/referralAttributionService';
import { resolvePublicAttributionContext } from '@/app/services/publicAttributionParams';
import type { MiMembresiaData } from '@/app/services/membershipService';

/**
 * Compra o renovación con la identidad de sesión; el perfil y el aviso usan el mismo flujo.
 * Capas y carga: sin peticiones al montar; al comprar usa el enlace de renovacion o referralAttributionService#resolverAccesoUnirmePipelineA y navega. Entrega comprar, comprando y correoDisponible.
 */
export function useComprarMembresia(datos: MiMembresiaData | null) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [comprando, setComprando] = useState(false);
  const correoDisponible = Boolean(user?.correo?.trim());
  const comprar = async () => {
    if (comprando) return;
    if (!correoDisponible) { toast.error('Inicia sesión con una cuenta que tenga un correo válido.'); return; }
    setComprando(true);
    try {
      let destino = datos?.renovacion?.disponible ? datos.renovacion.enlace : null;
      if (!destino) {
        const acceso = await resolverAccesoUnirmePipelineA(resolvePublicAttributionContext(location.search));
        if (!acceso.ok || !acceso.path) throw new Error(acceso.mensaje || 'No se pudo iniciar la compra de tu membresía.');
        destino = acceso.path;
      }
      const url = new URL(destino, window.location.origin);
      url.searchParams.set('compra', 'cuenta');
      if (url.origin !== window.location.origin) throw new Error('El enlace de compra no corresponde a este sitio.');
      navigate(`${url.pathname}${url.search}${url.hash}`);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No se pudo iniciar la compra.'); }
    finally { setComprando(false); }
  };
  return { comprar, comprando, correoDisponible };
}
