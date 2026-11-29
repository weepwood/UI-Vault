import type { ReactNode } from 'react';
export function HexColorInput(props: {
  color: string;
  disabled?: boolean;
  label?: string;
  onCommit: (color: string) => void;
}): ReactNode;
