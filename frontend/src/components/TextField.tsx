import { useId, type InputHTMLAttributes } from 'react'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  error?: string | null
}

/** Labelled input with an inline error that screen readers announce with the field. */
export function TextField({ label, error, className = '', ...input }: TextFieldProps) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-300">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`w-full rounded-lg border bg-slate-900 px-3 py-2 text-slate-100 placeholder-slate-500 outline-none transition focus:ring-2 ${
          error
            ? 'border-red-500 focus:ring-red-500/40'
            : 'border-slate-700 focus:border-indigo-400 focus:ring-indigo-400/40'
        } ${className}`}
        {...input}
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  )
}