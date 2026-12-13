import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { EyeIcon, EyeOffIcon } from './Icons'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  error?: string | null
  hint?: string
  leadingIcon?: ReactNode
  wrapperClassName?: string
}

/** Labelled input with an inline error, optional leading icon, and password visibility toggle. */
export function TextField({
  label,
  error,
  hint,
  leadingIcon,
  wrapperClassName = '',
  className = '',
  type = 'text',
  ...input
}: TextFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  const [showPassword, setShowPassword] = useState(false)

  const isPassword = type === 'password'
  const effectiveType = isPassword && showPassword ? 'text' : type

  return (
    <div className={wrapperClassName}>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium tracking-wide text-zinc-300">
        {label}
      </label>
      <div className="relative">
        {leadingIcon && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-zinc-500">
            {leadingIcon}
          </span>
        )}
        <input
          id={id}
          type={effectiveType}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`w-full rounded-xl border bg-[#0C0E13] py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-all duration-150 focus:ring-2 ${
            leadingIcon ? 'pl-9' : 'px-3.5'
          } ${isPassword ? 'pr-10' : 'pr-3.5'} ${
            error
              ? 'border-rose-500/70 focus:border-rose-400 focus:ring-rose-500/25'
              : 'border-white/10 hover:border-white/20 focus:border-violet-500 focus:ring-violet-500/25'
          } disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
          {...input}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-1.5 flex items-center rounded-lg px-2 text-zinc-400 transition-colors hover:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
          >
            {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
          </button>
        )}
      </div>
      {hint && !error && <p className="mt-1.5 text-xs text-zinc-500">{hint}</p>}
      {error && (
        <p id={errorId} className="mt-1.5 text-xs font-medium text-rose-400">
          {error}
        </p>
      )}
    </div>
  )
}