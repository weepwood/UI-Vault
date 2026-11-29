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
