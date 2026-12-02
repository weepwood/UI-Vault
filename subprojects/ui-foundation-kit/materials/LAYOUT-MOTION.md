# Layout and motion components (React 19)

Install individual modules using the existing Registry. Import
`assets/ui/layout-motion.css` and optionally the Foundation theme CSS.
The parent owns selection/order; components do not persist business data.

- **foundation-react-animated-tabs**: Radix 1.4.3 owns selection, disabled
  options, focus, ARIA and keyboard handling. A visual-only FLIP indicator
  measures the selected tab, starts from the currently visible geometry when
  interrupted, and settles using WAAPI. Reduced motion snaps; ResizeObserver
  remeasures geometry, including when tab IDs are reordered. It preserves
  position/width, not physical velocity. Set `activationMode="manual"`
  when focus changes should not mount expensive content: arrows move
  focus, Enter or Space confirms. The default `automatic` retains the
  original behavior. Use `duration={0}` to stop motion immediately,
  including an in-progress indicator transition. Disabling the tablist
  stops user changes without clearing the host's selected content.
- **foundation-react-sortable-list**: dnd-kit core 6.3.1, sortable 10.0.0,
  utilities 3.2.2, React/ReactDOM 19. A controlled single-column list with
  pointer and keyboard sensors, stable unique IDs, a dedicated handle,
  Escape cancellation, Chinese screen-reader feedback, and reduced-motion
  styling. Enable `showMoveButtons` for an alternative to dragging on each
  row. An edge action has `aria-disabled` without dropping focus when the row
  arrives at the boundary. Whole-list `disabled` turns off both input paths.
  Use onReorder to reconcile
  IDs with domain records; no cross-list, virtualization or persistence.
  dnd-kit uses legacy global JSX declaration types; the included narrow
  React 19 declaration bridge supplies two aliases. No skipLibCheck override.
  This bridge is intended for React 19, not React 18 or other JSX runtimes.

These original UI-Vault wrappers are MIT. Radix and dnd-kit are separate
MIT dependencies, not vendored in Registry payloads. Install the declared
versions in the host, verify installed versions and execute real host tests.
