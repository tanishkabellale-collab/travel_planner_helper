import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[8px] font-sans text-[16px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 min-h-[44px] cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--green)] text-[#FFF8EA] hover:bg-[var(--green-hover)] border border-[var(--green)]",
        maroon:
          "bg-[var(--maroon)] text-[#FFF8EA] hover:bg-[var(--maroon-deep)] border border-[var(--maroon)]",
        gold:
          "bg-[var(--gold)] text-[var(--ink)] hover:bg-[#D4A039] border border-[#C99632]",
        outline:
          "bg-[var(--card)] text-[var(--ink)] border border-[var(--border)] hover:bg-[#F5E7C8]",
        ghost:
          "bg-transparent text-[var(--ink)] hover:bg-[#EFE0BF] border border-transparent",
        danger:
          "bg-[var(--danger)] text-white hover:bg-[#7F1717] border border-[var(--danger)]",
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
