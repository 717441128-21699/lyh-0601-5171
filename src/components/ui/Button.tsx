import * as React from "react"
import { cn } from "@/lib/utils"
import { Loader2 } from "lucide-react"

const Slot = ({ children, className, ...props }: React.HTMLAttributes<HTMLElement> & { children: React.ReactElement }) => {
  return React.cloneElement(children, {
    className: cn(children.props.className, className),
    ...props,
  })
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "destructive" | "default"
  size?: "sm" | "md" | "lg"
  isLoading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      rightIcon,
      disabled,
      children,
      asChild = false,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-50 disabled:cursor-not-allowed"

    const variants = {
      primary:
        "bg-sky-500 text-white hover:bg-sky-600 shadow-lg shadow-sky-500/20",
      default:
        "bg-sky-500 text-white hover:bg-sky-600 shadow-lg shadow-sky-500/20",
      secondary:
        "bg-slate-700 text-slate-100 hover:bg-slate-600",
      outline:
        "border border-slate-600 text-slate-200 hover:bg-slate-700 hover:border-sky-500",
      ghost: "bg-transparent hover:bg-slate-700 hover:text-white",
      destructive:
        "bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-500/20",
    }

    const sizes = {
      sm: "h-8 px-3 text-sm",
      md: "h-10 px-4 text-sm",
      lg: "h-12 px-6 text-base",
    }

    const classes = cn(baseStyles, variants[variant], sizes[size], className)

    if (asChild) {
      return (
        <Slot className={classes} {...(props as any)}>
          {children as React.ReactElement}
        </Slot>
      )
    }

    return (
      <button
        className={classes}
        ref={ref}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
        {!isLoading && leftIcon}
        {children}
        {rightIcon}
      </button>
    )
  }
)
Button.displayName = "Button"

export { Button }
