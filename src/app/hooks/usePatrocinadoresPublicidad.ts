import { useEffect, useRef, useState } from 'react';
import { obtenerPatrocinadoresPublicidad, type PatrocinadoresPublicidad } from '@/app/services/contenidoDestacadoService';
const inicial: PatrocinadoresPublicidad = { corporativos: [], usuarios: [], siguiente: null };

export function usePatrocinadoresPublicidad(value = '') {
  const [datos, setDatos] = useState(inicial);
  const [buscar, setBuscar] = useState('');
  const [valorConsultado, setValorConsultado] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const peticion = useRef(0);

  // Cada cambio de búsqueda, valor o versión marca la carga y limpia el error durante el render (también al montar).
  const [claveConsulta, setClaveConsulta] = useState<{ buscar: string; value: string; version: number } | null>(null);
  if (!claveConsulta || claveConsulta.buscar !== buscar || claveConsulta.value !== value || claveConsulta.version !== version) {
    setClaveConsulta({ buscar, value, version });
    setCargando(true);
    setError('');
  }

  useEffect(() => {
    const actual = ++peticion.current;
    const timer = setTimeout(() => {
      obtenerPatrocinadoresPublicidad({ buscar, seleccionado: value })
        .then(respuesta => { if (actual === peticion.current) { setDatos(respuesta); setValorConsultado(value); } })
        .catch(fallo => { if (actual === peticion.current) setError(fallo.message || 'No se pudieron consultar los patrocinadores.'); })
        .finally(() => { if (actual === peticion.current) setCargando(false); });
    }, 250);
    // El contador del ref se invalida al limpiar el efecto; no es un nodo del DOM.
    const peticionCierre = peticion; return () => { clearTimeout(timer); peticionCierre.current++; };
  }, [buscar, value, version]);

  const cargarMas = async () => {
    if (!datos.siguiente || cargando) return;
    const actual = peticion.current;
    setCargando(true);
    try {
      const pagina = await obtenerPatrocinadoresPublicidad({ buscar, despues: datos.siguiente, seleccionado: value });
      if (actual !== peticion.current) return;
      setDatos(prev => ({ ...pagina, usuarios: [...new Map([...prev.usuarios, ...pagina.usuarios].map(usuario => [usuario.id, usuario])).values()] }));
      setError('');
    } catch (fallo) {
      if (actual === peticion.current) setError(fallo instanceof Error ? fallo.message : 'No se pudieron cargar más usuarios.');
    } finally {
      if (actual === peticion.current) setCargando(false);
    }
  };


  return { datos, buscar, setBuscar, valorConsultado, cargando, error, cargarMas, actualizar: () => setVersion(prev => prev + 1) };
}
