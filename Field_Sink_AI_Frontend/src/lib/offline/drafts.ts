/** Local drafts for the Finish wizard (FSA-661). A draft survives reload and app kill (crash-safe write). */
import { read, remove, write } from './storage';

export interface FinishDraft {
  step: number;
  notes: string;
  log?: { summary: string; root_cause_id?: string | null; parts_used?: Record<string, unknown>[]; hours?: number } | null;
  logConfirmed?: boolean;
  signoffRequested?: boolean;
  afterUploadId?: string | null;
  updatedAt?: number;
}

const key = (woId: string) => `draft:finish:${woId}`;

export const loadFinishDraft = (woId: string): FinishDraft | null => read<FinishDraft>(key(woId))?.value ?? null;
export const saveFinishDraft = (woId: string, d: FinishDraft) => write(key(woId), { ...d, updatedAt: Date.now() }, 'draft');
export const clearFinishDraft = (woId: string) => remove(key(woId));
