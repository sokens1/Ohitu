
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AuthProvider } from "./contexts/AuthContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import PublicHomePage from "./pages/PublicHomePage";
import PublicResults from "./pages/public/PublicResults";
import Dashboard from "./pages/Dashboard";
import DashboardModernSimple from "./pages/DashboardModernSimple";
import ProtectedRoute from "./components/ProtectedRoute";
import ElectionManagementUnified from "./pages/ElectionManagementUnified";
import UserManagement from "./pages/UserManagement";
import Results from "./pages/Results";
import CampaignManagement from "./pages/CampaignManagement";
import OperationDetail from "./pages/OperationDetail";
import Conversations from "./pages/Conversations";
import PublicHome from "./pages/public/PublicHome";
import NotFound from "./pages/NotFound";
import VotingCenters from "./pages/VotingCenters";
import Voters from "./pages/Voters";
import AuditLogs from "./pages/AuditLogs";
import NotificationsPage from "./pages/NotificationsPage";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import AdminPublicPreview from "./pages/AdminPublicPreview";
// Create QueryClient outside of component to avoid recreation on every render
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

const App = () => {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <NotificationProvider>
              <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                <Routes>
                  {/* Accueil public (refonte) : la connexion s'ouvre en dialogue ; /login l'ouvre d'office */}
                  <Route path="/" element={<PublicHome />} />
                  <Route path="/election/:slug/results" element={<PublicResults />} />
                  <Route path="/login" element={<PublicHome openLogin />} />
                  <Route path="/dashboard" element={<ProtectedRoute><DashboardModernSimple /></ProtectedRoute>} />
                  {/* Tous les rôles authentifiés voient leurs élections — RBAC géré dans ElectionManagementUnified */}
                  <Route path="/elections" element={<ProtectedRoute><ElectionManagementUnified /></ProtectedRoute>} />
                  <Route path="/centers" element={<ProtectedRoute allowedRoles={['super-admin', 'admin']}><VotingCenters /></ProtectedRoute>} />
                  <Route path="/voters" element={<ProtectedRoute allowedRoles={['super-admin']}><Voters /></ProtectedRoute>} />
                  <Route path="/users" element={<ProtectedRoute allowedRoles={['super-admin', 'admin']}><UserManagement /></ProtectedRoute>} />
                  <Route path="/audit" element={<ProtectedRoute allowedRoles={['super-admin']}><AuditLogs /></ProtectedRoute>} />
                  <Route path="/results" element={<ProtectedRoute><Results /></ProtectedRoute>} />
                  <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
                  <Route path="/privacy" element={<PrivacyPolicy />} />
                  <Route path="/public-preview" element={<ProtectedRoute><AdminPublicPreview /></ProtectedRoute>} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </BrowserRouter>
              <Toaster />
              <Sonner />
            </NotificationProvider>
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
};

export default App;
