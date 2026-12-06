import React, { Suspense, lazy } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import SmoothScrollProvider from './components/layout/SmoothScrollProvider';
import PageTransition from './components/layout/PageTransition';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/auth/ProtectedRoute';
import CustomCursor from './components/ui/CustomCursor';
import TicketSkeleton from './components/ui/TicketSkeleton';
import { TokenToaster } from './components/ui/TokenToast';

import LandingPage from './pages/LandingPage';

const HospitalsPage = lazy(() => import('./pages/HospitalsPage'));
const BoardPage = lazy(() => import('./pages/BoardPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const PatientDashboard = lazy(() => import('./pages/patient/PatientDashboard'));
const StaffConsole = lazy(() => import('./pages/staff/StaffConsole'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function RouteTicketLoader() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <TicketSkeleton lines={4} label="DISPENSING COUNTER VIEW" />
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const isTvBoard = location.pathname.startsWith('/board/');

  return (
    <SmoothScrollProvider>
      {/* Tactile SVG Paper Noise Grain Overlay */}
      <div className="paper-grain-overlay" aria-hidden="true" />

      {/* Custom Desktop Token-Pill Cursor */}
      <CustomCursor />

      {/* Perforated Slip Toast Container */}
      <TokenToaster />

      <div className={`min-h-screen flex flex-col ${isTvBoard ? 'bg-ink' : 'bg-paper'}`}>
        <Navbar />

        <main className="flex-1">
          <Suspense fallback={<RouteTicketLoader />}>
            <AnimatePresence mode="wait">
              <Routes location={location} key={location.pathname}>
                {/* Public Routes */}
                <Route
                  path="/"
                  element={
                    <PageTransition>
                      <LandingPage />
                    </PageTransition>
                  }
                />
                <Route
                  path="/hospitals"
                  element={
                    <PageTransition>
                      <HospitalsPage />
                    </PageTransition>
                  }
                />
                <Route
                  path="/board/:hospitalId"
                  element={
                    <PageTransition>
                      <BoardPage />
                    </PageTransition>
                  }
                />
                <Route
                  path="/login"
                  element={
                    <PageTransition>
                      <LoginPage />
                    </PageTransition>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <PageTransition>
                      <RegisterPage />
                    </PageTransition>
                  }
                />

                {/* Role-Protected Routes */}
                <Route
                  path="/patient"
                  element={
                    <ProtectedRoute roles={['patient']}>
                      <PageTransition>
                        <PatientDashboard />
                      </PageTransition>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/staff"
                  element={
                    <ProtectedRoute roles={['staff', 'admin']}>
                      <PageTransition>
                        <StaffConsole />
                      </PageTransition>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute roles={['admin']}>
                      <PageTransition>
                        <AdminDashboard />
                      </PageTransition>
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="*"
                  element={
                    <PageTransition>
                      <NotFoundPage />
                    </PageTransition>
                  }
                />
              </Routes>
            </AnimatePresence>
          </Suspense>
        </main>

        <Footer />
      </div>
    </SmoothScrollProvider>
  );
}
