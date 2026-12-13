import type { ReactNode } from 'react'
import { CheckIcon, TicketIcon } from './Icons'

interface AuthCardProps {
  title: string
  subtitle: string
  footer: ReactNode
  children: ReactNode
}

const HIGHLIGHTS = [
  'Instant seat confirmation with live availability',
  'Transparent ticket pricing with zero hidden steps',
  'Manage or cancel upcoming bookings anytime',
]

/** Shared split-panel frame for the sign-in and registration pages. */
export function AuthCard({ title, subtitle, footer, children }: AuthCardProps) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] w-full max-w-5xl items-center justify-center py-4 sm:py-8">
      <div className="grid w-full overflow-hidden rounded-3xl border border-white/10 bg-[#111318] shadow-2xl shadow-black/50 ring-1 ring-inset ring-white/5  lg:grid-cols-12">
        <aside className="relative hidden flex-col justify-between border-r border-white/8 bg-[#0D0F14] p-10 lg:col-span-5 lg:flex">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(124,58,237,0.18),transparent_60%)]"
          />
          <div className="relative">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-300">
              <TicketIcon className="h-3.5 w-3.5" />
              <span>Event Tickets</span>
            </div>
            <h2 className="mt-6 font-display text-2xl font-bold leading-snug tracking-tight text-white">
              Your front-row pass to unforgettable live events.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              Discover concerts, conferences, and local experiences—and book your seats in seconds.
            </p>
          </div>

          <ul className="relative mt-10 space-y-3.5">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-zinc-300">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-400 ring-1 ring-inset ring-emerald-500/25">
                  <CheckIcon className="h-3 w-3" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </aside>

        <div className="p-6 sm:p-10 lg:col-span-7">
          <div className="mx-auto max-w-md">
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">{subtitle}</p>
            <div className="mt-7">{children}</div>
            <p className="mt-7 border-t border-white/8 pt-6 text-center text-sm text-zinc-400">
              {footer}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}