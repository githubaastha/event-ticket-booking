import { Outlet } from 'react-router-dom'
import { Navbar } from './Navbar'

/** Layout route: sticky glass navbar on top, dark obsidian canvas below. */
export function AppShell() {
  return (
    <div className="relative min-h-screen bg-[#09090B] text-zinc-100">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(124,58,237,0.16),transparent)]"
      />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-violet-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      <header className="sticky top-0 z-40 border-b border-white/8  bg-[#09090B]/85 backdrop-blur-xl">
        <Navbar />
      </header>
      <main id="main" className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  )
}