import { useEffect, useState } from 'react';
import { fetchPerfilCorporativoPublico } from '@/app/services/perfilCorporativoPublicoService';
import { useVersionContenidoPublico } from './useVersionContenidoPublico';

/**
 * Razón social y correo de soporte del perfil corporativo público, usados en las pantallas de activación de cuenta.
 * Se vuelven a pedir en silencio cuando el admin modifica el perfil.
 * @returns `razonSocial` y `correoSoporte` (cadena vacía mientras no haya dato).
 */
export function useContactoCorporativoPublico() {
  const [razonSocial, setRazonSocial] = useState('');
  const [correoSoporte, setCorreoSoporte] = useState('');
  const version = useVersionContenidoPublico('perfil-corporativo');

  useEffect(() => {
    let activo = true;
    void fetchPerfilCorporativoPublico()
      .then((response) => {
        if (!activo) return;
        setRazonSocial(String(response?.perfil?.razon_social || '').trim());
        setCorreoSoporte(String(response?.perfil?.direccion_empresa_relacion?.correo_empresa || '').trim());
      })
      // En una recarga fallida se conserva lo que ya se muestra.
      .catch(() => { if (activo && version === 0) setRazonSocial(''); });
    return () => { activo = false; };
  }, [version]);

  return { razonSocial, correoSoporte };
}
