import React from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import SmoothScrollProvider from './components/layout/SmoothScrollProvider';
import PageTransition from './components/layout/PageTransition';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/auth/ProtectedRoute';
import CustomCursor from './components/ui/CustomCursor';
import { TokenToaster } from './components/ui/TokenToast';

import LandingPage from './pages/LandingPage';
import HospitalsPage from './pages/HospitalsPage';
import BoardPage from './pages/BoardPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import PatientDashboard from './pages/patient/PatientDashboard';
import StaffConsole from './pages/staff/StaffConsole';
import AdminDashboard from './pages/admin/AdminDashboard';
import NotFoundPage from './pages/NotFoundPage';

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
        </main>

        <Footer />
      </div>
    </SmoothScrollProvider>
  );
}
