// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TaskStatusBadge } from './Badge';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('TaskStatusBadge', () => {
  it('animates after the task status changes, but not on initial render', () => {
    const { rerender } = render(<TaskStatusBadge status="en_cours" />);
    const badge = screen.getByText('En cours');

    expect(badge.classList.contains('task-status-change')).toBe(false);

    rerender(<TaskStatusBadge status="termine" />);

    expect(screen.getByText('Terminé').classList.contains('task-status-change')).toBe(true);
  });

  it('removes the status animation after its short duration', () => {
    vi.useFakeTimers();
    const { rerender } = render(<TaskStatusBadge status="en_cours" />);

    rerender(<TaskStatusBadge status="termine" />);
    expect(screen.getByText('Terminé').classList.contains('task-status-change')).toBe(true);

    act(() => {
      vi.advanceTimersByTime(650);
    });

    expect(screen.getByText('Terminé').classList.contains('task-status-change')).toBe(false);
  });
});
