// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NotificationItem } from '../types/sgp';

const { apiMock, playSound } = vi.hoisted(() => ({
  apiMock: {
    getNotifications: vi.fn(),
    getUnreadCount: vi.fn(),
  },
  playSound: vi.fn(),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: true }),
}));
vi.mock('../services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../services/api')>()),
  api: apiMock,
}));
vi.mock('../utils/notificationSound', () => ({ playNotificationSound: playSound }));

import { NotificationsProvider, useNotifications } from './NotificationsContext';

const notification: NotificationItem = {
  id: 'notice-1',
  type: 'autre',
  message: 'Nouvelle notification',
  lue: false,
  created_at: '2026-12-11T00:00:00Z',
};

function RefreshButton() {
  const { refresh } = useNotifications();
  return <button onClick={() => void refresh()}>Actualiser</button>;
}

describe('NotificationsProvider son de notification', () => {
  afterEach(cleanup);

  it('joue le son uniquement pour une nouvelle notification non lue après le chargement initial', async () => {
    apiMock.getNotifications
      .mockResolvedValueOnce([notification])
      .mockResolvedValueOnce([notification, { ...notification, id: 'notice-2' }]);
    apiMock.getUnreadCount.mockResolvedValueOnce(1).mockResolvedValueOnce(2);

    render(
      <NotificationsProvider>
        <RefreshButton />
      </NotificationsProvider>
    );

    await waitFor(() => expect(apiMock.getNotifications).toHaveBeenCalledTimes(1));
    expect(playSound).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Actualiser' }));

    await waitFor(() => expect(playSound).toHaveBeenCalledTimes(1));
  });
});
