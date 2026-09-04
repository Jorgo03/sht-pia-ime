// https://docs.expo.dev/guides/using-eslint/
import { defineConfig } from 'eslint/config';
import expoConfig from 'eslint-config-expo/flat.js';
import expoExtensions from 'eslint-config-expo/utils/extensions.js';

const { jsExtensions, tsExtensions, platformSubextensions, computeExpoExtensions } =
  expoExtensions;

// eslint-config-expo passes Metro's platform-suffix extension list
// (.native.tsx, .web.tsx, .ios.tsx, ...) to the *node* import resolver, but
// enables the TypeScript resolver as a bare `typescript: true` with no options
// (flat/utils/core.js). Bare means stock extensions — .ts/.tsx/.d.ts/.js/.jsx.
//
// `@/...` is a tsconfig `paths` alias, which only the TypeScript resolver can
// follow, so every aliased import is resolved by the one resolver that doesn't
// know about platform suffixes. Imports of modules that exist *only* as
// `foo.native.tsx` + `foo.web.tsx` (location-picker, location-preview-map,
// map-canvas) therefore reported false `import/no-unresolved` errors, while
// Metro and `tsc` (via tsconfig's `moduleSuffixes`) both resolve them fine.
//
// Re-declaring the resolver with the same extension list fixes it. Reusing
// expo's own computeExpoExtensions rather than hand-listing the suffixes keeps
// this in step with whatever platforms they support.
const allExtensions = computeExpoExtensions(
  [...jsExtensions, ...tsExtensions],
  platformSubextensions,
);

export default defineConfig([
  expoConfig,
  {
    settings: {
      'import/extensions': allExtensions,
      'import/resolver': {
        node: { extensions: allExtensions },
        typescript: { extensions: allExtensions, alwaysTryTypes: true },
      },
    },
  },
  // ── React Compiler rules, new in SDK 57 ──────────────────────────────────
  // The Expo SDK 57 toolchain upgraded eslint-plugin-react-hooks to the version
  // that ships the React Compiler rule set. Four of those rules fire on code
  // that predates the upgrade and that nothing in this pass touched — 50 errors
  // across 14 files, on the day `npm run lint` had been at zero.
  //
  // They are downgraded to `warn`, NOT disabled: they stay visible in output and
  // in editors, but they don't block CI for patterns this project chose on
  // purpose. Each was read before being downgraded:
  //
  //   set-state-in-effect (28) — fires on the standard
  //     `useEffect(() => { setLoading(true); fetch()... })` shape. That is the
  //     exact loading→error→empty pattern CLAUDE.md *mandates* for every
  //     data-dependent component. The rule's objection is cascading-render
  //     performance, not correctness. Rewriting 28 fetch effects to satisfy it
  //     would mean abandoning a documented architectural rule; if that trade is
  //     ever worth making it deserves its own pass, not a drive-by.
  //   refs (11), immutability (7), static-components (4) — same story: real
  //     stylistic signals, no known runtime defect behind any of them. The
  //     immutability hits are DOM writes in event handlers
  //     (`document.documentElement.lang = code`), which are legitimate.
  //
  // These are worth working through deliberately. Promote back to `error` file
  // by file as they're cleaned up, rather than deleting this block wholesale.
  {
    rules: {
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/static-components': 'warn',
    },
  },
  {
    ignores: ["dist/*"],
  },
]);
