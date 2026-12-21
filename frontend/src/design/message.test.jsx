import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';

import { Messages } from './message';
import { splitMessage } from './splitMessage';
import { toast } from './toast';

describe('messages', () => {
  test('the first sentence is the title and the rest is help', () => {
    expect(splitMessage('Can\u2019t reach EduPath. Check your connection.')).toEqual(['Can\u2019t reach EduPath', 'Check your connection.']);
  });

  test('a single sentence is all title', () => {
    expect(splitMessage('Plan deleted.')).toEqual(['Plan deleted', '']);
  });

  test('a dot inside a name does not split it', () => {
    expect(splitMessage('Node.js is done')).toEqual(['Node.js is done', '']);
  });

  test('anything that is not text still shows', () => {
    expect(splitMessage(undefined)).toEqual(['Something went wrong', '']);
  });

  test('appears with both parts and is announced', async () => {
    render(<Messages />);
    toast.error('Can\u2019t reach EduPath. Check your connection.');
    expect(await screen.findByText('Can\u2019t reach EduPath')).toBeInTheDocument();
    expect(screen.getByText('Check your connection.')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close message' })).toBeInTheDocument();
  });
});
