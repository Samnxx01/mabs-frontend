import { Button } from '@/components/ui/button';
import type { ModeloNegocioBanner } from '@/app/services/modeloNegocioService';
import AffiliateBanner from '@/app/presentation/components/affiliate/AffiliateBanner';
import { POSICION_BOTON, resolverBannerFinal } from '@/app/presentation/pages/modelo-negocio/components/ModeloNegocioVista';

const EJES = [['botonX', 'Horizontal'], ['botonY', 'Vertical']] as const;

/** Vista previa del banner con los datos sin guardar; con «Solo el botón» permite acomodarlo. */
export default function CampoVistaBanner({ banner, onCambiar }: {
    banner: ModeloNegocioBanner;
    onCambiar: (cambios: Partial<ModeloNegocioBanner>) => void;
}) {
    const final = resolverBannerFinal(banner);
    const acomodable = final.imagenModo === 'COMPLETA' && final.sobreImagen === 'BOTON';

    return (
        <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
                Vista previa (aún sin guardar){acomodable ? '. Arrastra el botón o haz clic donde lo quieras.' : '.'}
            </p>
            <div className="overflow-hidden rounded-lg border [&>div]:!py-3">
                <AffiliateBanner
                    key={final.imagen}
                    contenidoFijo={final}
                    onCtaClick={() => undefined}
                    onUbicarBoton={acomodable ? (botonX, botonY) => onCambiar({ botonX, botonY }) : undefined}
                />
            </div>
            {acomodable ? (
                <div className="flex flex-wrap items-center gap-4">
                    {EJES.map(([campo, etiqueta]) => (
                        <label key={campo} className="flex min-w-[200px] flex-1 items-center gap-2 text-xs text-muted-foreground">
                            {etiqueta}
                            <input type="range" min={0} max={100} className="flex-1 accent-primary" value={final[campo]}
                                onChange={(e) => onCambiar({ [campo]: Number(e.target.value) })} />
                        </label>
                    ))}
                    <Button type="button" size="sm" variant="outline" onClick={() => onCambiar({ ...POSICION_BOTON })}>
                        Restablecer
                    </Button>
                </div>
            ) : null}
        </div>
    );
}
