import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Odometer, ToastProvider, useToast } from '../../src/components';
import { PhotoCarousel } from '../../src/features/shared/PhotoCarousel';

function Three() {
  const toast = useToast();
  return <button onClick={() => ['one', 'two', 'three', 'four'].forEach((t) => toast.info(t))}>go</button>;
}

describe('screen effects', () => {
  it('shows at most three toasts, newest on top', () => {
    render(
      <ToastProvider>
        <Three />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('go'));
    expect(screen.getAllByRole('status').map((t) => t.textContent)).toEqual(['four', 'three', 'two']);
  });

  it('shows the final number at once when reduced motion is asked for, and rolls up to it otherwise', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const still = render(<Odometer value={42} />);
    expect(still.container.textContent).toBe('42');
    still.unmount();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.useFakeTimers();
    const rolling = render(<Odometer value={42} />);
    expect(rolling.container.textContent).toBe('0');
    act(() => void vi.advanceTimersByTime(1500));
    expect(rolling.container.textContent).toBe('42');
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('steps through photos', () => {
    render(<PhotoCarousel count={2} render={(i) => <p>photo {i}</p>} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next photo' }));
    expect(screen.getByText('photo 1')).toBeInTheDocument();
    expect(screen.getByText('2 of 2')).toBeInTheDocument();
  });
});
