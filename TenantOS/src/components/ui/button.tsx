import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium cursor-pointer transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline:
          "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  ripple?: boolean;
}

const rippleTimeouts = new WeakMap<HTMLElement, number>();

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ripple = false, onPointerDown, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    const handlePointerDown: React.PointerEventHandler<HTMLButtonElement> = (event) => {
      const target = event.currentTarget;
      if (
        ripple &&
        event.isPrimary &&
        event.button === 0 &&
        !target.disabled &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        const bounds = target.getBoundingClientRect();
        target.style.setProperty("--ripple-x", `${event.clientX - bounds.left}px`);
        target.style.setProperty("--ripple-y", `${event.clientY - bounds.top}px`);
        target.dataset.rippleActive = "false";
        void target.offsetWidth;
        target.dataset.rippleActive = "true";

        const previousTimeout = rippleTimeouts.get(target);
        if (previousTimeout) window.clearTimeout(previousTimeout);
        rippleTimeouts.set(
          target,
          window.setTimeout(() => {
            if (!target.isConnected) return;
            delete target.dataset.rippleActive;
            rippleTimeouts.delete(target);
          }, 560),
        );
      }

      onPointerDown?.(event);
    };

    return (
      <Comp
        className={cn(
          buttonVariants({ variant, size, className }),
          ripple && "interactive-ripple-button",
        )}
        ref={ref}
        onPointerDown={handlePointerDown}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
