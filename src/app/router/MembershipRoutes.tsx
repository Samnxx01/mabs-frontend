import { Route, Routes } from 'react-router-dom';
import { lazy, Suspense, type ReactElement } from 'react';
import LoadingScreen from '@/app/presentation/components/common/LoadingScreen';
const MembershipPayment = lazy(() => import('../presentation/pages/membresia/MembershipPayment'));
const MembershipDashboard = lazy(() => import('../presentation/pages/membresia/MembershipDashboard'));
import { PrivateRoute } from './PrivateRoute';

export const MembershipRoutes = (): ReactElement => {
    return (
        <Suspense fallback={<LoadingScreen />}>
            <Routes>
                <Route path="pago" element={<MembershipPayment />} />
                <Route path="pago/:token" element={<MembershipPayment />} />
                <Route
                    path="dashboard"
                    element={
                        <PrivateRoute requireAdmin={false}>
                            <MembershipDashboard />
                        </PrivateRoute>
                    }
                />
            </Routes>
        </Suspense>
    );
};
