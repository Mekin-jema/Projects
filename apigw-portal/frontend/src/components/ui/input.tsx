import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, ...props }, ref) => (
    <input className={cn("ui-input", className)} ref={ref} {...props} />
  ),
);
Input.displayName = "Input";
