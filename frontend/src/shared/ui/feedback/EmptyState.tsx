import type { HTMLAttributes, ReactNode } from "react";
import "./EmptyState.css";

type EmptyStateProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
};

export function EmptyState({ children, className = "", ...props }: EmptyStateProps) {
  const classes = ["empty-state", className].filter(Boolean).join(" ");

  return (
    <div className={classes} {...props}>
      {children}
    </div>
  );
}
