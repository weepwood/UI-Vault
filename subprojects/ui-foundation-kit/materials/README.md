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
