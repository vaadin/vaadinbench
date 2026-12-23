import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import { App } from './App';

test('the welcome page includes the clinic and its main menu', () => {
  render(<MemoryRouter><App /></MemoryRouter>);
  expect(screen.getByAltText('Pets at the clinic')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Veterinarians' }).getAttribute('href')).toBe('/vets');
});
