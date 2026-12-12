/**
 * @module
 * Animación de entrada y datos corporativos de la pantalla de cuenta verificada (movido tal cual desde
 * VerificacionCuentaMembresia).
 *
 * Capas y carga:
 * - Hook: useContactoCorporativoPublico (perfil corporativo público, con recarga en vivo).
 * - Cuándo llama: al montar y cuando el admin modifica el perfil. Entrega: visible, razonSocial y correoSoporte.
 * - Limpieza: cancela el temporizador al desmontar. Caché: la que tenga el service.
 */
import { useEffect, useState } from 'react';
import { useContactoCorporativoPublico } from '@/app/hooks/branding/useContactoCorporativoPublico';

export function useVerificacionCuenta() {
  const [visible, setVisible] = useState(false);
  const { razonSocial, correoSoporte } = useContactoCorporativoPublico();

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 150);
    return () => clearTimeout(t);
  }, []);

  return { visible, razonSocial, correoSoporte };
}
