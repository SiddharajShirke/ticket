import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button, Card, Empty, ErrorState, FormField, Loading, Table } from '../../src/components';

describe('base components', () => {
  it('Button uses the touch-target button class and is disabled while busy', () => {
    render(<Button busy>Save</Button>);
    const b = screen.getByRole('button', { name: 'Save' });
    expect(b).toHaveClass('fs-btn'); // fs-btn has min-height 40 px; the coarse-pointer rule raises every control to 44 px
    expect(b).toBeDisabled();
  });

  it('FormField links the label, shows an error and uses the input class', () => {
    render(<FormField label="Name" error="Required" />);
    const input = screen.getByLabelText('Name');
    expect(input).toHaveClass('fs-input');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Required');
  });

  it('Table renders headers and rows', () => {
    render(<Table caption="Jobs" columns={[{ key: 'id', header: 'ID' }, { key: 'status', header: 'Status' }]} rows={[{ id: 'a', status: 'new' }]} rowKey={(r) => r.id} />);
    expect(screen.getByRole('columnheader', { name: 'Status' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'new' })).toBeInTheDocument();
  });

  it('Loading, Empty, Card and ErrorState render, and ErrorState retries', async () => {
    const retry = vi.fn();
    render(
      <>
        <Loading />
        <Empty message="Nothing here" />
        <Card title="Info">body</Card>
        <ErrorState detail="boom" onRetry={retry} />
      </>,
    );
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Info' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalledOnce();
  });
});
