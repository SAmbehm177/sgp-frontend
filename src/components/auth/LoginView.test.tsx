// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { loginMock } = vi.hoisted(() => ({
  loginMock: vi.fn(),
}));

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ login: loginMock }),
}));

import { LoginView } from './LoginView';

describe('LoginView attempt limit', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('affiche un décompte et bloque le bouton pendant la durée de sécurité', async () => {
    loginMock.mockRejectedValue({
      status: 429,
      message: 'Trop de tentatives.',
      retryAfter: 2,
    });

    render(<LoginView onSuccess={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('Adresse e-mail'), {
      target: { value: 'utilisateur@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Mot de passe'), {
      target: { value: 'mot-de-passe-invalide' },
    });
    fireEvent.submit(screen.getByRole('button', { name: 'Se connecter' }).closest('form')!);

    await act(async () => {
      await Promise.resolve();
    });

    const blockedButton = screen.getByRole('button', { name: 'Réessayez dans 0:02' }) as HTMLButtonElement;
    expect(blockedButton.disabled).toBe(true);
    expect(screen.getByRole('alert').textContent).toContain('Réessayez dans 0:02');

    await act(async () => {
      vi.advanceTimersByTime(2000);
    });

    expect((screen.getByRole('button', { name: 'Se connecter' }) as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByRole('alert').textContent).toContain('Trop de tentatives.');
  });
});
