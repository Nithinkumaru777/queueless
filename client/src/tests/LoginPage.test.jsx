import React from 'react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import LoginPage from '../pages/LoginPage';

const mockLogin = vi.fn();

vi.mock('../context/AuthContext', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useAuth: () => ({ login: mockLogin }),
  };
});

describe('LoginPage validation', () => {
  beforeEach(() => {
    mockLogin.mockReset();
  });

  function renderLogin() {
    return render(
      <LanguageProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </LanguageProvider>
    );
  }

  test('shows email validation error when submitted empty', () => {
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: /enter counter desk/i }));
    expect(screen.getByText(/enter your registered email address/i)).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  test('shows password validation error when email is filled but password is empty', () => {
    renderLogin();
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'patient@queueless.in' },
    });
    fireEvent.click(screen.getByRole('button', { name: /enter counter desk/i }));
    expect(screen.getByText(/enter your counter password/i)).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  test('renders quick demo buttons for all 3 roles', () => {
    renderLogin();
    expect(screen.getByText(/patient@queueless\.in/i)).toBeInTheDocument();
    expect(screen.getByText(/staff@queueless\.in/i)).toBeInTheDocument();
    expect(screen.getByText(/admin@queueless\.in/i)).toBeInTheDocument();
  });
});
