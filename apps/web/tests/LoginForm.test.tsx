import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LoginForm } from '../src/components/auth/LoginForm';

describe('LoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders login form with email and password fields', () => {
    render(<LoginForm onLoginSuccess={vi.fn()} />);
    
    expect(screen.getByLabelText(/analyst email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/access code/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /access command center/i })).toBeInTheDocument();
  });

  it('form submits without crashing', async () => {
    const onLoginSuccess = vi.fn();
    render(<LoginForm onLoginSuccess={onLoginSuccess} />);
    
    const emailInput = screen.getByLabelText(/analyst email/i);
    const passwordInput = screen.getByLabelText(/access code/i);
    const submitButton = screen.getByRole('button', { name: /access command center/i });
    
    await userEvent.type(emailInput, 'test@example.com');
    await userEvent.type(passwordInput, 'password123');
    await userEvent.click(submitButton);
    
    // Form should submit without throwing
    expect(submitButton).toBeInTheDocument();
  });
});