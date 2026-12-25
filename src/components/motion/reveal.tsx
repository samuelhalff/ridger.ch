import * as React from "react";

/**
 * DESIGN.md: motion stance is "still". Reveal used to fade every section up on
 * scroll; it now renders its children in their final state (same props, so
 * callers need no change, and no client JS).
 */
type RevealProps = {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  distance?: number;
  once?: boolean;
  amount?: number;
  from?: "bottom" | "top" | "left" | "right";
};

export default function Reveal({ children, className }: RevealProps) {
  return <div className={className}>{children}</div>;
}
