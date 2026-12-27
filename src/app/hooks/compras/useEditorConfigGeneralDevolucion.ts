import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import type { ConfigGeneralDevolucion } from '@/app/services/compras/catalogosDevolucionService';
import { alternarRol } from '@/app/utils/compras/nivelesAprobacion';

/**
 * Borrador de configuracion general. Reconciliacion de socket, conversion de campos y guardado viven en el hook.
 * Un cambio remoto nunca desmonta el editor ni sustituye valores locales pendientes.
 */
export function useEditorConfigGeneralDevolucion({ config, onGuardar }: {
  config: ConfigGeneralDevolucion;
  onGuardar: (valores: Partial<ConfigGeneralDevolucion>) => Promise<boolean>;
}) {
  const [valores, setValores] = useState(config);
  const sucio = useRef(false), revision = useRef(0), guardando = useRef(false);
  const recibido = useRef(config), versionRecibida = useRef(JSON.stringify(config));
  useEffect(() => {
    const version = JSON.stringify(config);
    recibido.current = config;
    if (version === versionRecibida.current) return;
    versionRecibida.current = version;
    if (!sucio.current) { setValores(config); return; }
    if (!guardando.current) toast.info('La configuracion de devoluciones cambio en otra sesion. Tus cambios sin guardar se conservan.',
      { toastId: 'devoluciones-config-borrador' });
  }, [config]);
  const poner = <K extends keyof ConfigGeneralDevolucion>(campo: K, valor: ConfigGeneralDevolucion[K]) => {
    sucio.current = true; revision.current++;
    setValores(prev => ({ ...prev, [campo]: valor }));
  };
  const guardar = async () => {
    const versionLocal = revision.current, versionRemota = versionRecibida.current;
    guardando.current = true;
    try {
      const ok = await onGuardar(valores);
      if (ok && revision.current === versionLocal) {
        sucio.current = false;
        if (versionRecibida.current !== versionRemota) setValores(recibido.current);
      }
    } finally { guardando.current = false; }
  };
  return { valores, guardar,
    cambiarHabilitado: (valor: boolean) => poner('habilitado', valor),
    cambiarExigeNota: (valor: boolean) => poner('exigeNotaCreditoParaCerrar', valor),
    cambiarMetodo: (valor: string) => poner('metodoCosto', valor === 'COSTO_VIGENTE' ? 'COSTO_VIGENTE' : 'COSTO_ORIGEN'),
    cambiarDiasEspera: (valor: string) => poner('diasMaxEsperaNotaCredito', Number(valor)),
    cambiarPlazo: (valor: string) => poner('plazoMaximoDiasPorDefecto', Number(valor)),
    cambiarTolerancia: (valor: string) => poner('toleranciaConciliacionNc', Number(valor)),
    /** Marca o desmarca un rol aprobador por defecto (se usa cuando ninguna regla de aprobación aplica). */
    alternarRolAprobador: (rolId: string) => poner('rolAprobadorPorDefectoIds', alternarRol(valores.rolAprobadorPorDefectoIds ?? [], rolId)),
  };
}
