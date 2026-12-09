/** Auth exclusivo de fixture; no lee storage/cookies, no genera JWT y no se incluye en el build de producto. */
import { createContext, useContext, type ReactNode } from 'react';
export const Contexto = createContext({ token: 'fixture', user: { _id: 'actor-a', rol: 'DIOS', auth: { tenantScope: { tenantSuperAdminId: 'raiz-simulada' } } } });
export const useAuth = () => useContext(Contexto);
export const AuthProvider = ({ children }: { children: ReactNode }) => <>{children}</>;
