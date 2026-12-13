const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEmail(email: string): string | null {
  const value = email.trim()
  if (!value) return 'Email is required.'
  if (!EMAIL_PATTERN.test(value)) return 'Enter a valid email address.'
  return null
}

export function validatePassword(password: string): string | null {
  return password ? null : 'Password is required.'
}

export function validateConfirmation(password: string, confirmation: string): string | null {
  if (!confirmation) return 'Confirm your password.'
  if (confirmation !== password) return 'Passwords do not match.'
  return null
}