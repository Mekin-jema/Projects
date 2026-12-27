import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "outline" | "ghost";
type ButtonSize = "default" | "sm" | "icon";

const variants: Record<ButtonVariant, string> = {
  primary: "ui-button-primary",
  outline: "ui-button-outline",
  ghost: "ui-button-ghost",
};
const sizes: Record<ButtonSize, string> = {
  default: "ui-button-default",
  sm: "ui-button-sm",
  icon: "ui-button-icon",
};

export function Button({
  className,
  variant = "primary",
  size = "default",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      className={cn("ui-button", variants[variant], sizes[size], className)}
      type={type}
      {...props}
    />
  );
}
