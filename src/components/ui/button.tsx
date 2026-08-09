import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-base font-medium ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 shadow-sm hover:shadow-md active:scale-95 md:active:scale-98",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/95",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 active:bg-destructive/95",
        outline:
          "border border-input bg-background hover:bg-accent hover:text-accent-foreground active:bg-accent/80",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80 active:bg-secondary/90",
        ghost: "hover:bg-accent hover:text-accent-foreground active:bg-accent/80",
        link: "text-primary underline-offset-4 hover:underline active:underline",
      },
      size: {
        default: "h-11 px-6 py-2 text-base font-medium md:h-10 md:px-5 md:text-sm",
        sm: "h-9 rounded-full px-4 text-sm font-medium md:h-8 md:px-3 md:text-xs",
        lg: "h-14 rounded-full px-10 text-lg font-medium md:h-12 md:px-8 md:text-base",
        xl: "h-16 rounded-full px-12 text-xl font-semibold md:h-14 md:px-10 md:text-lg",
        icon: "h-11 w-11 md:h-10 md:w-10",
        "icon-sm": "h-9 w-9 rounded-full md:h-8 md:w-8",
        "icon-lg": "h-14 w-14 rounded-full md:h-12 md:w-12",
        // Mobile-specific variants
        "mobile-touch": "h-12 px-6 py-3 text-base font-medium min-w-[48px] md:h-10 md:px-4 md:py-2",
        "mobile-large": "h-14 px-8 py-4 text-lg font-medium min-w-[56px] md:h-12 md:px-6 md:text-base",
        "mobile-compact": "h-10 px-4 py-2 text-sm font-medium min-w-[40px] md:h-9 md:px-3",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(
          buttonVariants({ variant, size, className }),
          // Enhanced mobile touch targets and interaction
          "mobile-tap-highlight touch-manipulation",
          // Better mobile focus states
          "focus:outline-none focus:ring-2 focus:ring-rose-400 focus:ring-offset-2 md:focus:ring-offset-1"
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
