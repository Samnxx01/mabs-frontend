

/** Tipos, constantes y utilidades de AlcanceReglasOcModal, separados del componente y de su hook. */
export type AlcanceReglasOcModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (ambitos: string[]) => void;
};


export const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : fallback;
