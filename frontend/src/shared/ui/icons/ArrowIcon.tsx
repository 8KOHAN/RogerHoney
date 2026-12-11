import type { SVGProps } from "react";

type ArrowDirection = "up" | "down" | "left" | "right" | "up-right" | "down-right";

type ArrowIconProps = SVGProps<SVGSVGElement> & {
  direction?: ArrowDirection;
  size?: number;
};

const arrowPaths: Record<ArrowDirection, string> = {
  up: "M12 19V5m-6 6 6-6 6 6",
  down: "M12 5v14m-6-6 6 6 6-6",
  left: "M19 12H5m6-6-6 6 6 6",
  right: "M5 12h14m-6-6 6 6-6 6",
  "up-right": "M6 18 18 6M8 6h10v10",
  "down-right": "M6 6 18 18M8 18h10V8",
};

export function ArrowIcon({
  direction = "up-right",
  size = 16,
  className,
  ...props
}: ArrowIconProps) {
  const classes = ["shared-arrow-icon", className].filter(Boolean).join(" ");

  return (
    <svg
      aria-hidden="true"
      className={classes}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      {...props}
    >
      <path d={arrowPaths[direction]} />
    </svg>
  );
}
