import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../src/components';
import type { WorkOrder } from '../../src/features/engineer/data';
import { OfferActions } from '../../src/features/engineer/OfferActions';
import { server } from '../../src/mocks/server';

const calls: string[] = [];
beforeAll(() => server.listen());
afterEach(() => {
  server.resetHandlers();
  calls.length = 0;
});
afterAll(() => server.close());

function open() {
  server.use(
    http.post('*/engineer/offers/:id/:answer', ({ params }) => {
      calls.push(`${params.answer} ${params.id}`);
      return HttpResponse.json({});
    }),
  );
  const done = vi.fn();
  render(
    <ToastProvider>
      <OfferActions wo={{ wo_id: 'wo-1', offer_id: 'of-9' } as WorkOrder} onDone={done}>
        <p>the job card</p>
      </OfferActions>
    </ToastProvider>,
  );
  return done;
}

function swipe(by: number) {
  const card = screen.getByText('the job card').parentElement!;
  const send = (type: 'pointerDown' | 'pointerMove' | 'pointerUp', clientX: number) => fireEvent[type](card, { pointerType: 'touch', clientX });
  send('pointerDown', 200);
  send('pointerMove', 200 + by);
  send('pointerUp', 200 + by);
}

describe('answering an offer', () => {
  it('asks "Are you sure?" before declining, by button or by swipe left', async () => {
    const done = open();
    fireEvent.click(screen.getByRole('button', { name: 'Decline' }));
    expect(screen.getByRole('dialog', { name: 'Are you sure?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    swipe(-150);
    expect(screen.getByRole('dialog', { name: 'Are you sure?' })).toBeInTheDocument();
    expect(calls).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Decline job' }));
    await waitFor(() => expect(done).toHaveBeenCalled());
    expect(calls).toEqual(['reject of-9']);
  });

  it('accepts on a swipe right, and ignores a short one', async () => {
    const done = open();
    swipe(30);
    expect(calls).toEqual([]);
    swipe(150);
    await waitFor(() => expect(done).toHaveBeenCalled());
    expect(calls).toEqual(['accept of-9']);
  });
});
