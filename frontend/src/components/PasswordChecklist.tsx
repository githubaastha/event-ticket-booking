import { PASSWORD_RULES } from '../auth/passwordRules'
import { CheckIcon } from './Icons'

/** Live list of the register password rules; turns emerald as each one is met. */
export function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul
      aria-label="Password requirements"
      className="mt-2.5 grid gap-1.5 rounded-xl border border-white/6 bg-[#0C0E13] p-3 text-xs sm:grid-cols-2"
    >
      {PASSWORD_RULES.map((rule) => {
        const met = rule.isMet(password)
        return (
          <li
            key={rule.id}
            data-met={met}
            className={`flex items-center gap-2 transition-colors ${
              met ? 'text-emerald-400' : 'text-zinc-400'
            }`}
          >
            <span
              aria-hidden="true"
              className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                met
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                  : 'border-white/15 text-transparent'
              }`}
            >
              <CheckIcon className="h-2.5 w-2.5" />
            </span>
            <span>{rule.label}</span>
            <span className="sr-only">{met ? '(met)' : '(not met)'}</span>
          </li>
        )
      })}
    </ul>
  )
}