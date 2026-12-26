import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] font-sans text-[15px] font-medium transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 min-h-[44px] cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] border border-transparent",
        maroon:
          "bg-[var(--emergency)] text-[#F4EFE6] hover:bg-[var(--emergency-hover)] border border-transparent",
        gold:
          "bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] border border-transparent",
        outline:
          "bg-[var(--surface-raised)] text-[var(--text)] border border-[var(--hairline-strong)] hover:bg-[#27303E]",
        ghost:
          "bg-transparent text-[var(--text)] hover:bg-[var(--surface-raised)] border border-transparent",
        danger:
          "bg-[var(--emergency)] text-[#F4EFE6] hover:bg-[var(--emergency-hover)] border border-transparent",
      },
      size: {
        default: "px-4 py-2",
        sm: "px-3 py-1.5 text-[14px] min-h-[44px]",
        lg: "px-6 py-3 text-[16px] min-h-[48px]",
        icon: "h-[44px] w-[44px] p-0 shrink-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { buttonVariants };
