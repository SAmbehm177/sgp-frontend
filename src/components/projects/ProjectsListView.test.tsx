// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { apiMock } = vi.hoisted(() => ({
  apiMock: {
    getProjets: vi.fn(),
  },
}));

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ isAdmin: false }),
}));

vi.mock('../../context/ToastContext', () => ({
  useToast: () => ({ success: vi.fn() }),
}));

vi.mock('../../services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/api')>()),
  api: apiMock,
}));

import { ProjectsListView } from './ProjectsListView';

describe('ProjectsListView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('affiche les noms des chefs de projet dans les cartes', async () => {
    apiMock.getProjets.mockResolvedValue([
      {
        id: 1,
        titre: 'Portail des services citoyens',
        description: 'Modernisation du portail.',
        date_debut: '2026-01-01',
        date_fin_prevue: '2026-12-31',
        statut: 'en_cours',
        created_at: '2026-01-01',
        membres_count: 3,
        taux_avancement: 25,
        chefs_noms: ['Ariel Traore', 'Camille Yao'],
      },
    ]);

    render(<ProjectsListView onNavigate={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText('Ariel Traore, Camille Yao')).toBeTruthy();
    });
    expect(screen.getByText(/Chefs de projet/)).toBeTruthy();
  });
});
