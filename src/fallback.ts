// SPDX-License-Identifier: MIT
/**
 * Two helpers over `ButtonStore` for hosts that keep buttons on a server and want a local
 * copy to fall back on: `withFallback` (choose a store by a probe, never by a guess) and
 * `copyButtons` (merge one store into another by id, never deleting).
 */
import type { ButtonStore } from './types';

/** A store that knows which of two it is using. */
export interface FallbackStore extends ButtonStore {
  /** Which store serves calls once the probe settled; probes first when no call has yet. A transient probe failure counts as `primary`: it is staying there. */
  active(): Promise<'primary' | 'fallback'>;
}

export interface FallbackOptions {
  /** Whether a probe error means the primary does not exist for this user. Default: HTTP 401 (signed out) or 404 (no user store), read from `error.status` as enlace-store's errors carry it. Any other error (network, 5xx, 403 CSRF) is transient and stays on the primary. */
  isUnavailable?: (error: unknown) => boolean;
}

const hasStatus = (e: unknown, ...codes: number[]) => codes.includes((e as { status: number } | undefined)?.status as number);

/**
 * `primary` while it answers, else `fallback`. The first call probes `primary.getList({})` once: it
 * answers, so the primary is used for good; it is unavailable (`isUnavailable`), so the fallback is;
 * anything else is transient, so the primary is kept, and its errors reach the panel's
 * store notice call by call.
 */
export function withFallback(
  primary: ButtonStore,
  fallback: ButtonStore,
  { isUnavailable = (e) => hasStatus(e, 401, 404) }: FallbackOptions = {},
): FallbackStore {
  let chosen: Promise<'primary' | 'fallback'> | undefined;
  const active = () =>
    (chosen ??= primary.getList({}).then(
      () => 'primary',
      (e) => (isUnavailable(e) ? 'fallback' : 'primary'),
    ));
  const via =
    <K extends 'getList' | 'create' | 'update' | 'delete'>(k: K) =>
    async (...a: Parameters<ButtonStore[K]>) =>
      (((await active()) === 'primary' ? primary : fallback)[k] as (...x: unknown[]) => never)(...a);
  return { active, getList: via('getList'), create: via('create'), update: via('update'), delete: via('delete') } as FallbackStore;
}

export interface CopyOptions {
  /** Ids not to copy: ones an earlier call settled, so a button deleted from `to` since stays deleted. */
  skipIds?: readonly string[];
}
export interface CopyResult {
  /** Ids now in `to` that this call settled: created, or found there already (a create refused as a duplicate, HTTP 412 or 409, counts as done). */
  copied: string[];
  failed: { id: string; error: unknown }[];
}

/**
 * Merge by id: creates in `to` each button of `from` whose id `to` lacks. Reads `from` and `to`
 * once (a read error throws); then one failed create does not stop the rest. Never updates or
 * deletes, in either store; the copy keeps the id.
 */
export async function copyButtons(from: ButtonStore, to: ButtonStore, { skipIds = [] }: CopyOptions = {}): Promise<CopyResult> {
  const have = (await to.getList({})).data.map((x) => x.id);
  const copied: string[] = [];
  const failed: CopyResult['failed'] = [];
  for (const b of (await from.getList({})).data) {
    if (skipIds.includes(b.id)) continue;
    try {
      have.includes(b.id) || (await to.create(b));
      copied.push(b.id);
    } catch (error) {
      hasStatus(error, 409, 412) ? copied.push(b.id) : failed.push({ id: b.id, error });
    }
  }
  return { copied, failed };
}
