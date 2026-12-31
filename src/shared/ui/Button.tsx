import type { ComponentProps } from 'react'

const VARIANTS = {
  primary: 'bg-red font-semibold text-on-red hover:brightness-110',
  outline: 'border border-line hover:border-ink',
}

type ButtonProps = ComponentProps<'button'> & { variant?: keyof typeof VARIANTS }

export function Button({ variant = 'outline', className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`min-h-11 rounded-lg px-3.5 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}
