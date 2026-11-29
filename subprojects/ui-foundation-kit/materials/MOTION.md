# Continuous disclosure (React 19)
Install foundation-react-continuous-disclosure via the existing Registry.
Import dist/theme.css and assets/ui/continuous-disclosure.css; use
ContinuousDisclosure from src/components/ContinuousDisclosure.jsx.
The parent owns open and onOpenChange. Keep the content mounted; closed content
is inert. Parent layout owns bottom anchoring and content spacing.
This is the original UI-Vault independent CSS Grid recipe from the measured
progress-panel study, not third-party source. 340ms Grid, 220ms opacity, 300ms
chevron; native CSS transition reversal, reduced-motion support. No claim of
velocity continuity or spring physics. Test the actual host before shipping.

## Spring disclosure (1.2.0-rc.3)

Install `foundation-react-spring-disclosure` and import the same CSS and
`SpringDisclosure` from `src/components/SpringDisclosure.jsx`. The controller
uses a scalar critically damped spring (21 rad/s), analytic time integration,
retargeting without resetting position/velocity, and a pointer grip. The parent
owns `open`/`onOpenChange`; the grip follows pointer travel, release chooses a
target using a bounded velocity projection, cancellation returns to the
controlled target. ArrowDown/ArrowUp open/close; keyboard activation toggles.
ResizeObserver tracks the inner natural height; reduced motion snaps, and RAF
stops on convergence or unmount. No general multi-axis gesture or FLIP engine.
Pure `spring-motion.js` and generated TypeScript declarations are included.
The maintained sources are TypeScript in the full UI-Vault repository;
installed JSX/JS paths are intentionally compatible with existing hosts.
