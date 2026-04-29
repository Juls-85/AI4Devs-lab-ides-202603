import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../App';

const fillRequiredFields = () => {
  fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Ana' } });
  fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Ruiz' } });
  fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'ana@example.com' } });
  fireEvent.change(screen.getByLabelText(/phone/i), { target: { value: '600123123' } });
  fireEvent.change(screen.getByLabelText(/address/i), { target: { value: 'Calle Mayor 1' } });
  fireEvent.change(screen.getByLabelText(/education/i), { target: { value: 'Computer Science' } });
  fireEvent.change(screen.getByLabelText(/work experience/i), {
    target: { value: '3 years in recruiting' },
  });
};

beforeEach(() => {
  global.fetch = jest.fn();
});

afterEach(() => {
  jest.resetAllMocks();
});

test('shows required field errors when submitting empty form', async () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /add candidate/i }));
  fireEvent.click(screen.getByRole('button', { name: /save candidate/i }));

  expect(await screen.findAllByText(/this field is required/i)).toHaveLength(7);
  expect(screen.getByText(/cv file is required/i)).toBeInTheDocument();
});

test('shows invalid email error', async () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /add candidate/i }));
  fillRequiredFields();
  fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: 'invalid-email' } });
  const file = new File(['pdf-content'], 'cv.pdf', { type: 'application/pdf' });
  fireEvent.change(screen.getByLabelText(/cv \(pdf or docx\)/i), { target: { files: [file] } });
  fireEvent.click(screen.getByRole('button', { name: /save candidate/i }));

  expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();
});

test('renders success and backend error feedback', async () => {
  const mockedFetch = global.fetch as jest.Mock;

  mockedFetch.mockResolvedValueOnce({
    ok: true,
    json: async () => ({ message: 'Candidate added successfully.' }),
  });

  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /add candidate/i }));
  fillRequiredFields();
  const file = new File(['pdf-content'], 'cv.pdf', { type: 'application/pdf' });
  fireEvent.change(screen.getByLabelText(/cv \(pdf or docx\)/i), { target: { files: [file] } });
  fireEvent.click(screen.getByRole('button', { name: /save candidate/i }));

  expect(await screen.findByText(/candidate added successfully/i)).toBeInTheDocument();

  mockedFetch.mockResolvedValueOnce({
    ok: false,
    json: async () => ({ error: 'Server unavailable' }),
  });

  fillRequiredFields();
  fireEvent.change(screen.getByLabelText(/cv \(pdf or docx\)/i), { target: { files: [file] } });
  fireEvent.click(screen.getByRole('button', { name: /save candidate/i }));

  await waitFor(() => {
    expect(screen.getByText(/server unavailable/i)).toBeInTheDocument();
  });
});
