import React from 'react';
import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import LiveWaitRing from '../components/ui/LiveWaitRing';

describe('LiveWaitRing', () => {
  test('renders SVG ring and children content', () => {
    const { container } = render(
      <LiveWaitRing peopleAhead={2} status="waiting" enableVibration={false}>
        <span>12 mins</span>
      </LiveWaitRing>
    );
    expect(screen.getByText('12 mins')).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeInTheDocument();
  });
});
