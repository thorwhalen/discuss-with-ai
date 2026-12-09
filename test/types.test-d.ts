/**
 * Type-level checks (run by `tsc --noEmit`, no runtime): a zodal DataProvider fits ButtonStore
 * with no adapter, and RecordSchema fits a DocSchema-shaped type.
 */
import type { DataProvider } from '@zodal/store';
import type { ButtonStore, DiscussionButton, RecordSchema } from '../src/types';

export const providerFitsStore = (p: DataProvider<DiscussionButton>): ButtonStore => p;

interface DocSchemaLike<T> {
  safeParse(input: unknown): { success: true; data: T } | { success: false; error: unknown };
  parse(input: unknown): T;
}
export const schemaFitsDocSchema = (s: RecordSchema<DiscussionButton>): DocSchemaLike<DiscussionButton> => s;
