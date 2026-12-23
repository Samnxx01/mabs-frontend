/**
 * Abre para imprimir (o descarga, si el navegador bloquea la ventana) el PDF de la factura electrónica aceptada.
 * Presenter: coordina el servicio HTTP, el estado de carga y el error; el componente solo muestra el botón.
 * EN: Opens (or downloads) the accepted invoice PDF; tracks loading and error.
 */
import { useCallback, useState } from 'react';
import { descargarRepresentacionGraficaFactura } from '@/app/services/dianService';

export function useFacturaElectronicaPdf(facturaId: string, numero: string) {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const imprimir = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const blob = await descargarRepresentacionGraficaFactura(facturaId);
      const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const ventana = window.open(url, '_blank'); // sin «noopener»: con él window.open devuelve null siempre.
      if (!ventana) {
        // Ventana bloqueada: se descarga el archivo.
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = `factura-electronica-${String(numero || 'factura').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e: unknown) {
      setError((e as Error)?.message || 'No se pudo generar el PDF de la factura electrónica.');
    } finally {
      setCargando(false);
    }
  }, [facturaId, numero]);

  return { imprimir, cargando, error };
}
