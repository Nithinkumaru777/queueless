import React from 'react';
import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import PerforatedTicket from '../components/ui/PerforatedTicket';
import FlapNumber from '../components/ui/FlapNumber';

describe('Ticket component with ETA', () => {
  test('renders OPD slip with token number, department, and ETA', () => {
    const token = {
      label: 'A-050',
      departmentName: 'General Medicine',
      hospitalName: 'Victoria Hospital',
      peopleAhead: 3,
      etaMinutes: 18,
    };

    render(
      <PerforatedTicket
        headerLeft={token.hospitalName}
        headerRight={token.departmentName}
        footerStub={<span>Estimated wait: ~{token.etaMinutes} mins</span>}
      >
        <FlapNumber value={token.label} size="lg" variant="paper" />
        <p data-testid="eta-badge">{token.etaMinutes}m ({token.peopleAhead} ahead)</p>
      </PerforatedTicket>
    );

    expect(screen.getByText('Victoria Hospital')).toBeInTheDocument();
    expect(screen.getByText('General Medicine')).toBeInTheDocument();
    expect(screen.getByLabelText('Token A-050')).toBeInTheDocument();
    expect(screen.getByTestId('eta-badge')).toHaveTextContent('18m (3 ahead)');
    expect(screen.getByText(/Estimated wait: ~18 mins/i)).toBeInTheDocument();
  });
});
