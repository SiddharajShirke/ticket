import { useEffect, useState } from 'react';
import { listOutbox, subscribeOutbox, type OutboxItem } from '../lib/offline/outbox';

export function useOutbox(): OutboxItem[] {
  const [items, setItems] = useState<OutboxItem[]>(() => listOutbox());
  useEffect(() => subscribeOutbox(setItems), []);
  return items;
}
