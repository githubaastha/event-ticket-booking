import type { ReactNode } from 'react'

interface AuthCardProps {
  title: string
  subtitle: string
  footer: ReactNode
  children: ReactNode
}

/** Shared frame for the sign-in and registration pages. */
export function AuthCard({ title, subtitle, footer, children }: AuthCardProps) {
  return (
    <div className="w-full max-w-md px-4 py-8">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl shadow-black/30 sm:p-8">
        <h1 className="text-3xl font-bold tracking-tight text-indigo-400">{title}</h1>
        <p className="mt-2 text-sm text-slate-400">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
      <p className="mt-6 text-center text-sm text-slate-400">{footer}</p>
    </div>
  )
}