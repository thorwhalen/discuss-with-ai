// SPDX-License-Identifier: MIT
/**
 * The package version, injected from package.json at build time (tsup and vitest `define`
 * `__VERSION__`), so there is one place to bump it.
 */
declare const __VERSION__: string;

/** The package version, e.g. `0.1.0`. */
export const VERSION: string = __VERSION__;

/** The major version, the segment of the published schema ids. */
export const MAJOR: string = VERSION.split('.')[0] as string;
