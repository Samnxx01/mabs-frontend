/**
 * Marco de una pestaña con vista propia: declara qué vista consume las APIs y monta el contenido solo cuando está
 * resuelta. Sin ruta registrada no se llaman APIs (fallarían) y se explica cómo registrarla.
 */
import type { ReactNode } from 'react';
import MarcadorConsumoVista from '@/app/router/MarcadorConsumoVista';
import { useVistaPestana } from '@/app/hooks/compras/useVistaPestana';
import { PANTALLAS_COMPRAS, type PestanaConfigDevolucion } from '@/app/services/compras/vistasConfigDevolucion';
import { BannerInfo, SkeletonFilas } from './CompraUi';

export function PestanaVista({ pestana, children }: { pestana: PestanaConfigDevolucion; children: ReactNode }): React.ReactElement {
  const v = useVistaPestana(pestana.componente);

  if (!v.listo) return <SkeletonFilas />;
  if (!v.vista) {
    return (
      <BannerInfo
        tipo="warning"
        mensaje={`Esta pestaña no tiene vista registrada. Cree una ruta con componente "${pestana.componente}" y path "${pestana.pathSugerido}" (o registre la pantalla completa). Vea la pestaña Alcance.${v.aviso ? ` ${v.aviso}` : ''}`}
      />
    );
  }
  return (
    <div className="space-y-3">
      {v.aviso ? <BannerInfo tipo="warning" mensaje={v.aviso} /> : null}
      {!v.propia ? <BannerInfo tipo="info" mensaje={`Usa la vista de la pantalla completa. Para darle alcance propio registre el componente "${pestana.componente}".`} /> : null}
      <MarcadorConsumoVista componente={v.componente} ruta={v.vista}>{children}</MarcadorConsumoVista>
    </div>
  );
}

/** Marco de una pantalla completa: usa solo su propia ruta registrada (sin respaldo de otra pantalla). */
export function VistaPantalla({ componente, children }: { componente: string; children: ReactNode }): React.ReactElement {
  const v = useVistaPestana(componente, componente);
  const sugerido = PANTALLAS_COMPRAS.find((p) => p.componente === componente)?.pathSugerido;

  if (!v.listo) return <div className="p-6"><SkeletonFilas /></div>;
  if (!v.vista) {
    return (
      <div className="p-6">
        <BannerInfo tipo="warning" mensaje={`No se encontró una única ruta con componente "${componente}". Regístrela${sugerido ? ` (path sugerido "${sugerido}")` : ''}.${v.aviso ? ` ${v.aviso}` : ''}`} />
      </div>
    );
  }
  return (
    <>
      {v.aviso ? <div className="px-6 pt-6"><BannerInfo tipo="warning" mensaje={v.aviso} /></div> : null}
      <MarcadorConsumoVista componente={componente} ruta={v.vista}>{children}</MarcadorConsumoVista>
    </>
  );
}
