import { useState, useRef, useEffect, useCallback } from 'react';

import { extraerCufeDeQr, QrScannerModalProps } from './qrScannerModalTipos';

/**
 * Estado, efectos y acciones de QrScannerModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useQrScannerModal(props: QrScannerModalProps) {
  const { onCufeDetectado, onClose } = props;

  const videoRef = useRef<HTMLVideoElement>(null);

  const streamRef = useRef<MediaStream | null>(null);

  const rafRef = useRef<number>(0);

  const [error, setError] = useState<string | null>(null);

  const [detectando, setDetectando] = useState(false);


  const detener = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
  }, []);


  useEffect(() => {
    const iniciar = async () => {
      if (!('BarcodeDetector' in window)) {
        setError('Tu navegador no soporta BarcodeDetector. Usa Chrome 88+ o Edge 88+.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setDetectando(true);
        // BarcodeDetector no está en los tipos TS estándar: se accede por una forma mínima de `window`.
        const { BarcodeDetector } = window as unknown as { BarcodeDetector: new (opciones: { formats: string[] }) => { detect: (fuente: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } };
        const detector = new BarcodeDetector({ formats: ['qr_code'] });

        const escanear = async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) {
            rafRef.current = requestAnimationFrame(escanear);
            return;
          }
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0) {
              const cufe = extraerCufeDeQr(codes[0].rawValue);
              if (cufe) {
                detener();
                onCufeDetectado(cufe);
                return;
              }
            }
          } catch { /* continuar */ }
          rafRef.current = requestAnimationFrame(escanear);
        };
        rafRef.current = requestAnimationFrame(escanear);
      } catch (e: unknown) {
        setError((e as Error)?.message?.includes('Permission')
          ? 'Permiso de cámara denegado. Actívalo en la configuración del navegador.'
          : 'No se pudo acceder a la cámara.');
      }
    };
    void iniciar();
    return () => detener();
  }, [detener, onCufeDetectado]);


  const handleClose = () => { detener(); onClose(); };

  return {
    videoRef,
    handleClose,
    error,
    detectando,
  };
}
