/**
 * @module
 * Animación de entrada y datos corporativos de la pantalla de cuenta verificada (movido tal cual desde
 * VerificacionCuentaMembresia).
 *
 * Capas y carga:
 * - Service: perfilCorporativoPublicoService#fetchPerfilCorporativoPublico (perfil corporativo público).
 * - Cuándo llama: una vez al montar. Entrega: visible, razonSocial y correoSoporte.
 * - Limpieza: cancela el temporizador e ignora la respuesta al desmontar. Caché: la que tenga el service.
 */
import { useEffect, useState } from 'react';
import { fetchPerfilCorporativoPublico } from '@/app/services/perfilCorporativoPublicoService';

export function useVerificacionCuenta() {
  const [visible, setVisible] = useState(false);
  const [razonSocial, setRazonSocial] = useState('');
  const [correoSoporte, setCorreoSoporte] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 150);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    let activo = true;
    void fetchPerfilCorporativoPublico()
      .then((response) => {
        if (!activo) return;
        setRazonSocial(String(response?.perfil?.razon_social || '').trim());
        setCorreoSoporte(String(response?.perfil?.direccion_empresa_relacion?.correo_empresa || '').trim());
      })
      .catch(() => { if (activo) setRazonSocial(''); });
    return () => { activo = false; };
  }, []);

  return { visible, razonSocial, correoSoporte };
}
