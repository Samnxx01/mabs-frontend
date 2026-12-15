import { type DiosRecursoRow,type DiosRecursoSuiteJerarquia } from "@/app/services/gobernanza/support/diosReglaRecursosJerarquia";
import { type NodoRuta } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { type JerarquiaResponse } from "@/app/services/tenantUsuariosService";
import { useRef,useState } from "react";

export function useGobernanzaRecursosEstado() {

    const [rutasJerarquia, setRutasJerarquia] = useState<NodoRuta[]>([]);

    const [diosRecursosJerarquiaTree, setDiosRecursosJerarquiaTree] = useState<DiosRecursoSuiteJerarquia[]>([]);

    const [diosRecursosJerarquiaFlat, setDiosRecursosJerarquiaFlat] = useState<DiosRecursoRow[]>([]);

    const [diosRecursosJerarquiaLoading, setDiosRecursosJerarquiaLoading] = useState(false);

    const [diosRecursosByFormId, setDiosRecursosByFormId] = useState<Record<string, DiosRecursoRow>>({});

    const [suiteSelByEndpoint, setSuiteSelByEndpoint] = useState<Record<string, string>>({});

    const [expandedModulos, setExpandedModulos] = useState<Set<string>>(new Set());

    const [usuariosDestinoSel, setUsuariosDestinoSel] = useState<Record<string, string[]>>({});

    const [usuariosDisponibles, setUsuariosDisponibles] = useState<Record<string, {
        id: string;
        label: string;
    }[]>>({});

    const [loadingUsuarios, setLoadingUsuarios] = useState<Record<string, boolean>>({});

    const jerarquiaUsuariosRef = useRef<JerarquiaResponse | null>(null);
  return { rutasJerarquia, setRutasJerarquia, diosRecursosJerarquiaTree, setDiosRecursosJerarquiaTree, diosRecursosJerarquiaFlat, setDiosRecursosJerarquiaFlat, diosRecursosJerarquiaLoading, setDiosRecursosJerarquiaLoading, diosRecursosByFormId, setDiosRecursosByFormId, suiteSelByEndpoint, setSuiteSelByEndpoint, expandedModulos, setExpandedModulos, usuariosDestinoSel, setUsuariosDestinoSel, usuariosDisponibles, setUsuariosDisponibles, loadingUsuarios, setLoadingUsuarios, jerarquiaUsuariosRef };
}
