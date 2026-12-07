import React from 'react';
import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LanguageProvider } from '../context/LanguageContext';
import RubberStamp from '../components/ui/RubberStamp';

describe('RubberStamp', () => {
  test('renders translated status label in English', () => {
    render(
      <LanguageProvider>
        <RubberStamp status="serving" />
      </LanguageProvider>
    );
    expect(screen.getByText('NOW SERVING')).toBeInTheDocument();
  });

  test('renders custom label override when provided', () => {
    render(
      <LanguageProvider>
        <RubberStamp status="waiting" label="HELD" size="xs" />
      </LanguageProvider>
    );
    expect(screen.getByText('HELD')).toBeInTheDocument();
  });
});
