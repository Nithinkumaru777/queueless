import React from 'react';
import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import FlapNumber from '../components/ui/FlapNumber';

describe('FlapNumber', () => {
  test('renders split-flap token label with accessible text', () => {
    render(<FlapNumber value="A-047" size="md" variant="dark" />);
    const board = screen.getByLabelText('Token A-047');
    expect(board).toBeInTheDocument();
    expect(board.textContent).toContain('A');
    expect(board.textContent).toContain('0');
    expect(board.textContent).toContain('4');
    expect(board.textContent).toContain('7');
  });

  test('renders numeric counter values cleanly', () => {
    render(<FlapNumber value={42} size="sm" variant="marigold" />);
    const board = screen.getByLabelText('Token 42');
    expect(board).toBeInTheDocument();
    expect(board.textContent).toContain('4');
    expect(board.textContent).toContain('2');
  });
});
