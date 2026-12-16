import React from 'react';
import { useAboutUs } from '@/app/hooks/contenido-publico/useAboutUs';
import AboutUsView from './AboutUsView';
import AboutUsWidget from './AboutUsWidget';
import AboutUsModal from './AboutUsModal';

/** Selecciona la variante visual; la carga y los destinos viven en el modelo de contenido. */
export default function AboutUs({ previewPath, soloEtiqueta, excluirEtiqueta }: { previewPath?: string; soloEtiqueta?: string; excluirEtiqueta?: string } = {}): React.ReactElement | null {
    const { bloques, irAlDestino } = useAboutUs({ previewPath });
    const normalizar = (valor?: string) => String(valor || '').trim().toLowerCase();
    const visibles = bloques.filter(bloque =>
        (!soloEtiqueta || normalizar(bloque.etiqueta) === normalizar(soloEtiqueta))
        && (!excluirEtiqueta || normalizar(bloque.etiqueta) !== normalizar(excluirEtiqueta)));
    if (!visibles.length) return null;

    return (
        <>
            {visibles.map(({ id, contenido, visual }) => {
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
