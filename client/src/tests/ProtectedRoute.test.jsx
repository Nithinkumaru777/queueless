import React from 'react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from '../components/auth/ProtectedRoute';

const mockUseAuth = vi.fn();

vi.mock('../context/AuthContext', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useAuth: () => mockUseAuth(),
  };
});

function renderProtected(roles, initialPath = '/protected') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<div>LOGIN_PAGE</div>} />
        <Route path="/patient" element={<div>PATIENT_HOME</div>} />
        <Route path="/staff" element={<div>STAFF_HOME</div>} />
        <Route path="/admin" element={<div>ADMIN_HOME</div>} />
        <Route
          path="/protected"
          element={
            <ProtectedRoute roles={roles}>
              <div>PROTECTED_CONTENT</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  test('redirects unauthenticated users to /login', () => {
    mockUseAuth.mockReturnValue({ user: null, loading: false, isAuthenticated: false });
    renderProtected(['patient']);
    expect(screen.getByText('LOGIN_PAGE')).toBeInTheDocument();
  });

  test('redirects patient away from staff route to /patient', () => {
    mockUseAuth.mockReturnValue({
      user: { _id: '1', role: 'patient' },
      loading: false,
      isAuthenticated: true,
    });
    renderProtected(['staff', 'admin']);
    expect(screen.getByText('PATIENT_HOME')).toBeInTheDocument();
  });

  test('redirects staff away from admin route to /staff', () => {
    mockUseAuth.mockReturnValue({
      user: { _id: '2', role: 'staff' },
      loading: false,
      isAuthenticated: true,
    });
    renderProtected(['admin']);
    expect(screen.getByText('STAFF_HOME')).toBeInTheDocument();
  });

  test('renders protected content when role matches', () => {
    mockUseAuth.mockReturnValue({
      user: { _id: '3', role: 'admin' },
      loading: false,
      isAuthenticated: true,
    });
    renderProtected(['admin']);
    expect(screen.getByText('PROTECTED_CONTENT')).toBeInTheDocument();
  });
});
