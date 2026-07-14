import { Routes, Route } from "react-router-dom";
import { ProtectedRoute } from "./ProtectedRoute";
import { useAuth } from "../providers/useAuth";
import { Navigate } from "react-router-dom";
import { AppLayout } from "../shared/components/AppLayout";
import { lazy, Suspense } from "react";

// Públicas
const Login = lazy(() => import("../features/auth/pages/Login"));
const Register = lazy(() => import("../features/auth/pages/Register"));
const ForgotPassword = lazy(() => import("../features/auth/pages/ForgotPassword"));
const ResetPassword = lazy(() => import("../features/auth/pages/ResetPassword"));
const Unauthorized = lazy(() => import("../shared/components/Unauthorized"));
const NotFound = lazy(() => import("../shared/components/NotFound"));
const ProfilePage = lazy(() => import("../features/auth/pages/ProfilePage"));

// Privadas
const AprendizDashboard = lazy(
  () => import("../features/appointments/pages/AprendizDashboard"),
);
const ProfessionalDashboard = lazy(
  () => import("../features/appointments/pages/ProfessionalDashboard"),
);
const InstructorDashboard = lazy(
  () => import("../features/instructor/pages/InstructorDashboard"),
);
const CoordinationDashboard = lazy(
  () => import("../features/dashboard/pages/CoordinationDashboard"),
);
const AdminDashboard = lazy(
  () => import("../features/admin/pages/AdminDashboard"),
);
const CalendarView = lazy(
  () => import("../features/calendar/pages/CalendarView"),
);
const ClinicalHistory = lazy(
  () => import("../features/clinical/pages/ClinicalHistory"),
);
const AppointmentHistory = lazy(
  () => import("../features/appointments/pages/AppointmentHistory"),
);
const ChatPage = lazy(
  () => import("../features/chat/pages/ChatPage"),
);
const PQRSPage = lazy(
  () => import("../features/pqrs/pages/PQRSPage"),
);
const ActivitiesPage = lazy(
  () => import("../features/activities/pages/ActivitiesPage"),
);
const SessionManagement = lazy(
  () => import("../features/auth/pages/SessionManagement"),
);

function LayoutWrapper({ children }) {
  return <AppLayout>{children}</AppLayout>;
}

export function AppRoutes() {
  const { getDashboardRoute } = useAuth();

  return (
    <Suspense fallback={<div className="loading-screen">Cargando...</div>}>
      <Routes>
        {/* RUTAS PÚBLICAS */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* RUTA AUTOMÁTICA - Detecta rol y redirige */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute requiredPermission="appointments.view_own">
              <LayoutWrapper>
                <AprendizDashboard />
              </LayoutWrapper>
            </ProtectedRoute>
          }
        />

        {/* PROFESIONAL - Gestión de citas */}
        <Route
          path="/professional"
          element={
            <ProtectedRoute requiredPermission="appointments.view_dependency">
              <LayoutWrapper>
                <ProfessionalDashboard />
              </LayoutWrapper>
            </ProtectedRoute>
          }
        />

        {/* INSTRUCTOR - Novedades y búsqueda */}
        <Route
          path="/instructor"
          element={
            <ProtectedRoute requiredPermission="novelties.create">
              <LayoutWrapper>
                <InstructorDashboard />
              </LayoutWrapper>
            </ProtectedRoute>
          }
        />

        {/* CALENDARIO - Profesionales y coordinación */}
        <Route
          path="/calendar"
          element={
            <ProtectedRoute
              requiredPermissions={[
                "appointments.view_dependency",
                "appointments.view_all",
              ]}
            >
              <LayoutWrapper>
                <CalendarView />
              </LayoutWrapper>
            </ProtectedRoute>
          }
        />

        {/* HISTORIAL CLÍNICO */}
        <Route
          path="/clinical-history"
          element={
            <ProtectedRoute requiredPermission="clinical.view_dependency">
              <LayoutWrapper>
                <ClinicalHistory />
              </LayoutWrapper>
            </ProtectedRoute>
          }
        />

        {/* HISTORIAL DE CITAS - Aprendiz */}
        <Route
          path="/appointments/history"
          element={
            <ProtectedRoute requiredPermission="appointments.view_own">
              <LayoutWrapper>
                <AppointmentHistory />
              </LayoutWrapper>
            </ProtectedRoute>
          }
        />

        {/* CHAT - Todos los autenticados */}
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <LayoutWrapper>
                <ChatPage />
              </LayoutWrapper>
            </ProtectedRoute>
          }
        />

        {/* PQRS - Todos los autenticados */}
        <Route
          path="/pqrs"
          element={
            <ProtectedRoute>
              <LayoutWrapper>
                <PQRSPage />
              </LayoutWrapper>
            </ProtectedRoute>
          }
        />

        {/* COORDINACIÓN */}
        <Route
          path="/coordination"
          element={
            <ProtectedRoute requiredPermission="reports.view_all">
              <LayoutWrapper>
                <CoordinationDashboard />
              </LayoutWrapper>
            </ProtectedRoute>
          }
        />

        {/* ADMIN */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredPermission="users.manage">
              <LayoutWrapper>
                <AdminDashboard />
              </LayoutWrapper>
            </ProtectedRoute>
          }
        />

        {/* PERFIL - Todos los autenticados */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <LayoutWrapper>
                <ProfilePage />
              </LayoutWrapper>
            </ProtectedRoute>
          }
        />

        {/* ACTIVIDADES - Coordinación y Admin */}
        <Route
          path="/activities"
          element={
            <ProtectedRoute requiredPermission="activities.manage">
              <LayoutWrapper>
                <ActivitiesPage />
              </LayoutWrapper>
            </ProtectedRoute>
          }
        />

        {/* GESTIÓN DE SESIONES - Solo Admin */}
        <Route
          path="/session-management"
          element={
            <ProtectedRoute requiredPermission="users.manage">
              <LayoutWrapper>
                <SessionManagement />
              </LayoutWrapper>
            </ProtectedRoute>
          }
        />

        {/* REDIRECCIÓN INICIAL */}
        <Route path="/" element={<Navigate to={getDashboardRoute()} replace />} />

        {/* 404 */}
        <Route
          path="*"
          element={
            <LayoutWrapper>
              <NotFound />
            </LayoutWrapper>
          }
        />
      </Routes>
    </Suspense>
  );
}
