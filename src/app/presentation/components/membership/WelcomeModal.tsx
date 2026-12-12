import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useWelcomeModal } from '@/app/hooks/contenido/useWelcomeModal';
import type { WelcomeModalProps } from '@/types/components';
import { sanitizeRichText } from '@/app/utils/sanitizeRichText';

/** Modal publicitario de bienvenida; la carga y la navegación viven en useWelcomeModal. */
export default function WelcomeModal({
    open: controlledOpen,
    onClose,
}: Partial<WelcomeModalProps> = {}): React.ReactElement {
    const { isOpen, modalContent, fondoListo, destinoBoton, handleAcquire, handleOpenChange } =
        useWelcomeModal(controlledOpen, onClose);

    if (!modalContent) {
        return <></>;
    }

    return (
        <Dialog open={isOpen} onOpenChange={handleOpenChange}>
            <DialogContent className="w-[95%] max-h-[90vh] overflow-hidden border-none p-0 sm:w-[80%] md:max-w-[800px]">
                <div className="sr-only">
                    <DialogTitle>{modalContent.titlePlain}</DialogTitle>
                    <DialogDescription>{modalContent.bodyPlain}</DialogDescription>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2">
                    <div
                        className="h-[200px] w-full bg-muted bg-contain bg-center bg-no-repeat md:h-[400px]"
                        style={{
                            backgroundImage: fondoListo ? `url(${fondoListo})` : undefined,
                        }}
                    />

                    <div className="flex flex-col justify-center p-6 sm:p-8">
                        <h2
                            className="mb-3 text-3xl font-bold text-primary"
                            dangerouslySetInnerHTML={{ __html: sanitizeRichText(modalContent.titleHtml) }}
                        />

                        {modalContent.subtitle ? (
                            <p className="mb-3 text-lg font-semibold">
                                {modalContent.subtitle}
                            </p>
                        ) : null}

                        <div
                            className="mb-4 text-lg text-muted-foreground"
                            dangerouslySetInnerHTML={{ __html: sanitizeRichText(modalContent.bodyHtml) }}
                        />

                        {modalContent.price ? (
                            <p className="mb-6 text-2xl font-semibold text-primary">
                                {modalContent.price}
                            </p>
                        ) : null}

                        {modalContent.buttonText && destinoBoton ? (
                            <Button
                                onClick={handleAcquire}
                                className="w-full rounded-lg py-6 text-lg font-semibold"
                            >
                                {modalContent.buttonText}
                            </Button>
                        ) : null}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
