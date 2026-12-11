// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Modal } from './Modal';

describe('Modal', () => {
  afterEach(cleanup);

  it('renders outside transformed page content so fixed positioning uses the viewport', () => {
    const { container, getByRole } = render(
      <div style={{ transform: 'translateY(0)' }}>
        <Modal isOpen onClose={() => {}} title="Créer un projet">
          Formulaire
        </Modal>
      </div>
    );

    const dialog = getByRole('dialog');
    expect(container.contains(dialog)).toBe(false);
    expect(dialog.parentElement).toBe(document.body);
  });
});
