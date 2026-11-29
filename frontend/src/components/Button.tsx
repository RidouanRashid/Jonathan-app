import type { ButtonHTMLAttributes } from 'react'

export type ButtonVariant = 'primary' | 'dark' | 'outline'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-white',
  dark: 'bg-ink text-white',
  outline: 'bg-transparent text-ink border border-border',
}

// Figma-component "Button" (node 3:39): Primary / Dark / Outline. h-50 rounded-14 px-16.
export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return (
    <button
      className={`h-[50px] rounded-[14px] px-4 text-[15px] font-bold ${variantClasses[variant]} ${className}`}
      {...props}
    />
  )
}
