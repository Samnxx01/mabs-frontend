import React from 'react';
import { useAboutUs } from '@/app/hooks/contenido-publico/useAboutUs';
import AboutUsView from './AboutUsView';
import AboutUsWidget from './AboutUsWidget';
import AboutUsModal from './AboutUsModal';

/** Selecciona la variante visual; la carga y los destinos viven en el modelo de contenido. */
export default function AboutUs({ previewPath }: { previewPath?: string } = {}): React.ReactElement | null {
    const { bloques, irAlDestino } = useAboutUs({ previewPath });
    if (!bloques.length) return null;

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
