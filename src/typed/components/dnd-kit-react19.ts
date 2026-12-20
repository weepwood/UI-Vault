// dnd-kit 6.x/10.x declarations still refer to the React 18 global JSX.Element and JSX.IntrinsicElements.
// Only the missing alias is supplied; React 19 remains the supported runtime.
import type {JSX as ReactJSX} from 'react';
declare global {
 // eslint-disable-next-line @typescript-eslint/no-namespace -- legacy third-party global JSX declarations
 namespace JSX {
  type Element=ReactJSX.Element;
  type IntrinsicElements=ReactJSX.IntrinsicElements;
 }
}
export {};
