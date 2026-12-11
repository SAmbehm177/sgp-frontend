// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { apiMock, toast } = vi.hoisted(() => ({
  apiMock: {
    isMatriculeAvailable: vi.fn(),
    createPersonnel: vi.fn(),
    grantAccess: vi.fn(),
  },
  toast: { success: vi.fn() },
}));

vi.mock('../../context/ToastContext', () => ({ useToast: () => toast }));
vi.mock('../../services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/api')>()),
  api: apiMock,
}));

import { PersonnelAdmin } from './PersonnelAdmin';

describe('PersonnelAdmin matricule', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('signale un matricule déjà utilisé avant la soumission et bloque la création', async () => {
    apiMock.isMatriculeAvailable.mockResolvedValue(false);
    const { getByRole, getByLabelText } = render(<PersonnelAdmin onAccessGranted={vi.fn()} />);

    fireEvent.click(getByRole('button', { name: 'Nouveau personnel et accès' }));
    fireEvent.change(getByLabelText('Matricule'), { target: { value: 'MAT-UNIQUE-001' } });

    await act(async () => {
      vi.advanceTimersByTime(300);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(apiMock.isMatriculeAvailable).toHaveBeenCalledWith('MAT-UNIQUE-001');
    expect(screen.getByRole('alert').textContent).toContain('Ce matricule est déjà attribué');
    expect((getByRole('button', { name: 'Créer le personnel et son accès' }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.submit(document.body.querySelector('form') as HTMLFormElement);
    expect(apiMock.createPersonnel).not.toHaveBeenCalled();
  });
});
