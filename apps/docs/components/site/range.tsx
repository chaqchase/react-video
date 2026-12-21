import type { ComponentProps, CSSProperties } from "react";

type RangeProps = Omit<ComponentProps<"input">, "type" | "value" | "min" | "max"> & {
  min: number;
  max: number;
  value: number;
};

/** Keep the filled track in sync with both keyboard changes and external resets. */
export function Range({ min, max, value, className = "", style, ...props }: RangeProps) {
  const progress = max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
  return (
    <input
      {...props}
      type="range"
      min={min}
      max={max}
      value={value}
      className={`site-range ${className}`}
      style={{ ...style, "--progress": `${progress * 100}%` } as CSSProperties}
    />
  );
}
