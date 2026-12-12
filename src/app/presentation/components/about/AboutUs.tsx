import { Silueta } from '@/app/presentation/components/common/Precarga';
import React from "react";
import { useAboutUs } from '@/app/hooks/contenido/useAboutUs';
import AboutUsView from './AboutUsView';
import AboutUsWidget from './AboutUsWidget';
import AboutUsModal from './AboutUsModal';

/** Contenidos de la ruta; la carga y las acciones de sus botones viven en `useAboutUs`. */
export default function AboutUs({ previewPath }: { previewPath?: string } = {}): React.ReactElement | null {
    const { bloques, ocultar, irAlDestino } = useAboutUs(previewPath);

    // Sin registros activos no se muestra nada: no hay contenido de respaldo.
    if (!bloques.length) {
        if (ocultar) return null;
        return (
            <div className="bg-background py-12 md:py-24" aria-busy="true">
                <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Silueta className="h-[420px] w-full !rounded-xl" />
                </div>
            </div>
        );
    }

    return (
        <>
            {bloques.map(({ id, contenido, visual }) => {
                const onBotonClick = () => { void irAlDestino(contenido); };

                if (visual.render === 'MODAL') {
                    return <AboutUsModal key={id} contenido={contenido} onBotonClick={onBotonClick} />;
                }

                // La tarjeta puede ir flotando en una esquina o plasmada en la página.
                if (visual.render === 'TARJETA') {
                    return (
                        <AboutUsWidget
                            key={id}
                            contenido={contenido}
                            onBotonClick={onBotonClick}
                            visual={visual}
                        />
                    );
                }

                return (
                    <AboutUsView
                        key={id}
                        contenido={contenido}
                        onBotonClick={onBotonClick}
                    />
                );
            })}
        </>
    );
}
