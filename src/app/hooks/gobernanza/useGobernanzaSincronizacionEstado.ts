import { useState } from "react";

export function useGobernanzaSincronizacionEstado() {

    const [diffPadreData, setDiffPadreData] = useState<{
        faltanEnHijo: {
            id: string;
            codigo: string | null;
            dominio: string | null;
            tipo: string | null;
            efecto: string | null;
            activo: boolean;
        }[];
        totalFaltantes: number;
        codigoPadre: string;
        faltanVistas: {
            id: string;
            name: string | null;
            path: string | null;
        }[];
        totalVistasHijoLeFaltan: number;
    } | null>(null);

    const [showDiffPadreModal, setShowDiffPadreModal] = useState(false);

    const [diffPoliticasSel, setDiffPoliticasSel] = useState<Set<string>>(new Set());

    const [diffVistasSel, setDiffVistasSel] = useState<Set<string>>(new Set());

    const [aplicandoDiffPadre, setAplicandoDiffPadre] = useState(false);
  return { diffPadreData, setDiffPadreData, showDiffPadreModal, setShowDiffPadreModal, diffPoliticasSel, setDiffPoliticasSel, diffVistasSel, setDiffVistasSel, aplicandoDiffPadre, setAplicandoDiffPadre };
}
