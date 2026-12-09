// SPDX-License-Identifier: MIT
/**
 * The one error class the package throws on purpose. Every failure a caller can act on
 * has a stable `code`; errors from a host's store, resolver or extractor pass through unchanged.
 */
import type { DiscussErrorCode } from './types';

/** Every error the package throws on purpose. */
export class DiscussError extends Error {
  readonly name = 'DiscussError' as const;
  constructor(
    readonly code: DiscussErrorCode,
    message: string,
    /** `invalid-button`: the issues. Otherwise whatever helps (`{ id }`, `{ url }`). */
    readonly details?: unknown,
  ) {
    super(message);
  }
}
