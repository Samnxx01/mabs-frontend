/** Animaciones propias de la pantalla de carga; se inyectan solo mientras está montada. */
export const ESTILOS_PANTALLA_CARGA = `
                    @keyframes pulse {
                        0%, 100% { opacity: 1; transform: scale(1); }
                        50% { opacity: .72; transform: scale(.96); }
                    }
                    @keyframes loadingBar {
                        0% { transform: translateX(-110%); }
                        100% { transform: translateX(330%); }
                    }
                    @keyframes softPulse {
                        0%, 100% { opacity: .58; transform: scale(.94); }
                        50% { opacity: 1; transform: scale(1.06); }
                    }
                    .animate-loadingBar {
                        animation: loadingBar 1.6s ease-in-out infinite;
                    }
                    .animate-softPulse {
                        animation: softPulse 2.4s ease-in-out infinite;
                    }
                `;
