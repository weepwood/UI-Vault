# Material editor source snapshots
Install via the existing public Registry. These are React 19 controlled controls,
not a complete application. Import `dist/theme.css` and `materials/material.css`;
wrap the controls in an element with class `ui-material-editor` (set
`data-theme="dark"` on the theme root for dark mode). Use host tokens as needed.

- `foundation-react-hex-color`: `src/components/MaterialColorInput.jsx`, props
  `color` (six-digit HEX), `label`, `disabled`, `onCommit(color)`.
- `foundation-react-gradient-editor`: `src/components/GradientStopEditor.jsx`.
- `foundation-react-shadow-editor`: `src/components/ShadowLayerEditor.jsx`.

Gradient/shadow use `src/components/material-contract.js`: initialize controlled
values from MATERIAL_DEFAULTS; merge patches and validate with normalizeMaterial.
materialStyle produces validated CSS values, never raw user CSS. numberProps(key)
returns host-owned input attributes and change handler; validate/clamp draft
numbers on commit. Supply onEditStart/onEditEnd and gradient onStart/onMove/onEnd
for host undo or transaction grouping (no-op if intentionally unsupported).
Callbacks and state are host-owned; no global storage or portal. The contract
uses the original pure workbench schema module to avoid diverging validation.
The supported model is two optional middle stops and two shadow layers, not an
arbitrary-length editor. Preserve both license notices. Candidate only; test
the target host before use.

## 1.2.0-rc.2: typed contracts and optional history

The delivered declarations cover MaterialValues, editor callbacks, numeric
keys and materialStyle. The optional pure material-history.js reducer supports
begin/patch/end, cancel, undo and redo with at most 50 history entries. Use
begin/end for a continuous interaction; host actions own when to cancel or
commit. Pointer cancellation in the original editor ends the transaction
at the last applied position; an explicit history cancel restores the initial
snapshot. Do not interpret native CSS disclosure as physical spring motion.

## 1.2.0-rc.3: canonical TypeScript

The maintained implementations live in the full UI-Vault repository under
src/typed. The installed JSX/JS and declarations are generated together; the
existing import paths and runtime validation are unchanged. A JavaScript
consumer does not need to install TypeScript. Do not edit a generated file in
the source repository; use npm run types:sync after editing the canonical source.
