import * as React from "react";

const badgeVariants = {
    default:
        "border-transparent bg-[var(--color-foreground)] text-[var(--color-surface)] shadow-none",
    secondary:
        "border-transparent bg-[var(--color-surface-strong)] text-[var(--color-foreground)]",
    outline: "text-[var(--color-foreground)] border-[var(--color-stroke)]",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
    variant?: keyof typeof badgeVariants;
}

export function Badge({
    className = "",
    variant = "default",
    ...props
}: BadgeProps) {
    return (
        <div
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider transition-colors ${badgeVariants[variant]} ${className}`}
            {...props}
        />
    );
}
