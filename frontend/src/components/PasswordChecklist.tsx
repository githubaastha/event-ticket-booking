import { PASSWORD_RULES } from '../auth/passwordRules'

/** Live list of the register password rules; turns green as each one is met. */
export function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul aria-label="Password requirements" className="mt-2 space-y-1 text-sm">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.isMet(password)
        return (
          <li
            key={rule.id}
            data-met={met}
            className={`flex items-center gap-2 transition-colors ${
              met ? 'text-emerald-400' : 'text-slate-400'
            }`}
          >
            <span aria-hidden="true" className="w-4 text-center">
              {met ? '✓' : '○'}
            </span>
            <span>{rule.label}</span>
            <span className="sr-only">{met ? '(met)' : '(not met)'}</span>
          </li>
        )
      })}
    </ul>
  )
}