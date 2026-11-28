import React from 'react';
import { formatUserDisplayLabel, isOpaqueDocumentId } from '@/app/utils/entityPublicId';
import type { ReferralChainNode } from '@/app/services/referidos/cadenaReferidos';

/** Piezas visuales de GestionReferidos. Tipos y cálculos viven en services/referidos. */
export const DetailBox = ({ icon, label, value, mono = false }: {
    icon: React.ReactNode;
    label: string;
    value: string | number;
    mono?: boolean;
}) => (
    <div className="p-3 bg-muted/30 rounded-lg space-y-1">
        <div className="flex items-center gap-2 text-muted-foreground">
            {icon}
            <span className="text-xs font-medium uppercase">{label}</span>
        </div>
        <p className={`text-sm font-semibold text-foreground ${mono ? 'font-mono' : ''} truncate`}>
            {value}
        </p>
    </div>
);

export const ReferralChain = ({ chain }: { chain: ReferralChainNode[] }) => {
    if (chain.length === 0) return null;

    return (
        <div className="relative">
            {/* Línea vertical continua de fondo */}
            <div className="absolute left-[17px] top-5 bottom-5 w-px bg-border/50 z-0" />

            <div className="space-y-1.5 relative z-10">
                {chain.map((node, index) => {
                    const label = node.isOrigen
                        ? 'Referidor'
                        : node.isDestino
                            ? 'Beneficiario'
                            : `Nivel ${index}`;

                    return (
                        <div key={`${node.usuarioId}-${index}`} className="flex items-center gap-3">
                            {/* Burbuja numerada con ring para "levantar" del fondo */}
                            <div
                                className={`
                                    w-[34px] h-[34px] rounded-full flex items-center justify-center
                                    text-xs font-bold flex-shrink-0 ring-2 ring-card
                                    ${node.isDestino
                                        ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/30'
                                        : node.isOrigen
                                            ? 'bg-success text-button-foreground shadow-sm shadow-success/30'
                                            : 'bg-muted-foreground/15 text-muted-foreground'
                                    }
                                `}
                            >
                                {index + 1}
                            </div>

                            {/* Tarjeta del nodo */}
                            <div
                                className={`
                                    flex-1 flex items-center justify-between px-3 py-2 rounded-lg border min-w-0
                                    ${node.isDestino
                                        ? 'bg-primary/5 border-primary/20'
                                        : node.isOrigen
                                            ? 'bg-success/10 dark:bg-success/20 border-success/20 dark:border-success'
                                            : 'bg-background border-border/50'
                                    }
                                `}
                            >
                                <div className="min-w-0 flex-1 mr-2">
                                    <p className="text-sm font-medium text-foreground truncate leading-snug">
                                        {formatUserDisplayLabel({
                                            nombre: node.nombre,
                                            correo: isOpaqueDocumentId(node.correo) ? null : node.correo,
                                            fallback: 'Usuario no identificado',
                                        })}
                                    </p>
                                    {node.nombre && node.correo && !isOpaqueDocumentId(node.correo) ? (
                                        <p className="text-[11px] text-muted-foreground truncate">{node.correo}</p>
                                    ) : null}
                                </div>

                                <span
                                    className={`
                                        flex-shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full border
                                        ${node.isDestino
                                            ? 'bg-primary/10 text-primary border-primary/25'
                                            : node.isOrigen
                                                ? 'bg-success/10 dark:bg-success/30 text-success-foreground dark:text-success-foreground border-success/30 dark:border-success'
                                                : 'bg-muted/60 text-muted-foreground border-border/60'
                                        }
                                    `}
                                >
                                    {label}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
