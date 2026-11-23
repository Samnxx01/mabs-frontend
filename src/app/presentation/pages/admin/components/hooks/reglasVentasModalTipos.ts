

/** Tipos, constantes y utilidades de ReglasVentasModal, separados del componente y de su hook. */
export interface ReglasVentasModalProps {

  open: boolean;

  onOpenChange: (open: boolean) => void;

  onChanged?: () => void;

}
