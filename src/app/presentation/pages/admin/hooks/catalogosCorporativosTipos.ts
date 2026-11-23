import { type CatalogoCorporativo } from '@/app/services/catalogoCorporativoService';

/** Tipos, constantes y utilidades de CatalogosCorporativos, separados del componente y de su hook. */
export interface EditDialogProps {
    item: CatalogoCorporativo | null;
    onClose: () => void;
    onSaved: () => void;
}
