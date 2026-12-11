// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const { authState, notificationState } = vi.hoisted(() => ({
  authState: {
    user: { name: 'Administrateur', email: 'admin@example.com' },
    personnel: null,
    logout: vi.fn(),
    isAdmin: true,
  },
  notificationState: {
    notifications: [],
    unreadCount: 0,
    refreshError: null,
    refresh: vi.fn(),
    markAsRead: vi.fn(),
    markAllAsRead: vi.fn(),
  },
}));

vi.mock('../../context/AuthContext', () => ({ useAuth: () => authState }));
vi.mock('../../context/NotificationsContext', () => ({ useNotifications: () => notificationState }));

import { Navbar } from './Navbar';

describe('Navbar notification bell', () => {
  afterEach(() => {
    cleanup();
    notificationState.unreadCount = 0;
  });

  it('rings when opened and replays when unread notifications change', () => {
    const props = {
      onToggleSidebar: vi.fn(),
      currentRoute: 'projets',
      onNavigate: vi.fn(),
    };
    const { rerender } = render(<Navbar {...props} />);
    const bellButton = screen.getByRole('button', { name: 'Notifications' });
    const firstBell = bellButton.querySelector('svg');

    expect(firstBell?.classList.contains('bell-ring')).toBe(false);

    fireEvent.click(bellButton);

    const openedBell = screen.getByRole('button', { name: 'Notifications' }).querySelector('svg');
    expect(openedBell?.classList.contains('bell-ring')).toBe(true);
    expect(openedBell).not.toBe(firstBell);

    notificationState.unreadCount = 1;
    rerender(<Navbar {...props} />);

    const updatedBell = screen.getByRole('button', { name: 'Notifications (1 non lues)' }).querySelector('svg');
    expect(updatedBell?.classList.contains('bell-ring')).toBe(true);
    expect(updatedBell).not.toBe(openedBell);
  });
});
