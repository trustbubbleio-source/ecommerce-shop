import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HOLIDAY_HOURS } from '../config/christmas-hours';
import { renderApp } from '../test/utils';

describe('Christmas / Holiday Hours page', () => {
  it('renders the holiday schedule and nav-facing title', async () => {
    renderApp('/christmas');

    expect(
      await screen.findByRole('heading', { level: 1, name: HOLIDAY_HOURS.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(HOLIDAY_HOURS.periodLabel)).toBeInTheDocument();
    expect(screen.queryByText('Christmas Eve')).not.toBeInTheDocument();
    expect(screen.queryByText('15 Dec')).not.toBeInTheDocument();
    expect(screen.getByText("New Year's Day")).toBeInTheDocument();
    expect(screen.getByText(/We had a break-in at our Båstad store/i)).toBeInTheDocument();
    expect(screen.getByText(/Someone broke into our Pokémon store/i)).toBeInTheDocument();
    expect(screen.getByText('Aiming to reopen')).toBeInTheDocument();
    expect(screen.getByText('Break-in')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /contact the store/i })).toHaveAttribute(
      'href',
      '/contact',
    );
  });
});
