export type PasswordRuleId =
  | 'length'
  | 'lowercase'
  | 'uppercase'
  | 'number'
  | 'symbol'
  | 'maxBytes'

export interface PasswordRule {
  id: PasswordRuleId
  /** Text for the register page checklist. */
  label: string
  isMet: (password: string) => boolean
}

const MIN_LENGTH = 8
const MAX_BYTES = 72

const utf8ByteLength = (value: string) => new TextEncoder().encode(value).length

/** The backend's register rules, in the order the checklist shows them. */
export const PASSWORD_RULES: PasswordRule[] = [
  {
    id: 'length',
    label: `At least ${MIN_LENGTH} characters`,
    isMet: (password) => [...password].length >= MIN_LENGTH,
  },
  {
    id: 'lowercase',
    label: 'One lowercase letter',
    isMet: (password) => /\p{Ll}/u.test(password),
  },
  {
    id: 'uppercase',
    label: 'One capital letter',
    isMet: (password) => /\p{Lu}/u.test(password),
  },
  {
    id: 'number',
    label: 'One number',
    isMet: (password) => /\p{N}/u.test(password),
  },
  {
    id: 'symbol',
    // A symbol is any character that is not a letter, a number or a space.
    label: 'One symbol (not a letter, number or space)',
    isMet: (password) => /[^\p{L}\p{N} ]/u.test(password),
  },
  {
    id: 'maxBytes',
    label: `At most ${MAX_BYTES} bytes`,
    isMet: (password) => utf8ByteLength(password) <= MAX_BYTES,
  },
]

/** Ids of the rules the password does not meet yet, in checklist order. */
export function unmetPasswordRules(password: string): PasswordRuleId[] {
  return PASSWORD_RULES.filter((rule) => !rule.isMet(password)).map((rule) => rule.id)
}

export const isPasswordValid = (password: string): boolean =>
  unmetPasswordRules(password).length === 0