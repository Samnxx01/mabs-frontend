import { BrowserRouter } from 'react-router-dom';
import AttributionLifecycle from './app/hooks/useAttributionLifecycle';
import CookieConsentNotice from './app/presentation/components/common/CookieConsentNotice';
import LayoutRoutes from './app/router/LayoutRoutes';
import { AuthProvider } from './app/providers/AuthProvider';
import CartProvider from './app/providers/CartProvider';
import { MembershipProvider } from './app/providers/MembershipProvider';
import BrandingProvider from './app/providers/BrandingProvider';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { Toaster } from './components/ui/sonner';
import CorporateFavicon from './app/presentation/components/common/CorporateFavicon';
import DeploymentUpdateNotice from './app/presentation/components/common/DeploymentUpdateNotice';
import EntornoAvisoNotice from './app/presentation/components/common/EntornoAvisoNotice';
import NotificacionesEnlaceReferido from './app/presentation/components/common/NotificacionesEnlaceReferido';
import ContenidoPublicoRealtimeBridge from './app/presentation/components/common/ContenidoPublicoRealtimeBridge';
import ReporteErrorModal from './app/presentation/components/common/ReporteErrorModal';
import SincronizadorEndpointsVista from './app/presentation/components/common/SincronizadorEndpointsVista';

function App(): React.ReactElement {
  return (
    <AuthProvider>
      <CorporateFavicon />
      <ContenidoPublicoRealtimeBridge />
      <NotificacionesEnlaceReferido />
      <DeploymentUpdateNotice />
      <EntornoAvisoNotice />
      <CartProvider>
        <MembershipProvider>
          <BrowserRouter>
            <AttributionLifecycle />
            <BrandingProvider>
              <SincronizadorEndpointsVista />
              <LayoutRoutes />
            </BrandingProvider>
          </BrowserRouter>
        </MembershipProvider>
      </CartProvider>
      <ToastContainer
        style={{ zIndex: 2147483647 }}
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />
      <Toaster position="top-right" richColors closeButton />
      <ReporteErrorModal />
      <CookieConsentNotice />
    </AuthProvider>
  );
}

export default App;
