import * as React from "react";

const buttonVariants = {
    primary:
        "bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-strong)] shadow-sm",
    secondary:
        "bg-[var(--color-surface-strong)] text-[var(--color-foreground)] border border-[var(--color-stroke)] hover:bg-[var(--color-stroke)]/40",
    outline:
        "border border-[var(--color-stroke)] bg-transparent hover:bg-[var(--color-surface-strong)] text-[var(--color-foreground)]",
    ghost:
        "hover:bg-[var(--color-surface-strong)] text-[var(--color-foreground)]",
};

const buttonSizes = {
    sm: "h-9 px-3 text-xs",
    md: "h-11 px-5 py-2 text-sm",
    lg: "h-14 px-8 py-3 text-base",
    icon: "h-11 w-11",
};

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: keyof typeof buttonVariants;
    size?: keyof typeof buttonSizes;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className = "", variant = "primary", size = "md", ...props }, ref) => {
        return (
            <button
                ref={ref}
                className={`inline-flex items-center justify-center rounded-[var(--radius-lg)] font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 ${buttonVariants[variant]} ${buttonSizes[size]} ${className}`}
                {...props}
            />
        );
    },
);
Button.displayName = "Button";
