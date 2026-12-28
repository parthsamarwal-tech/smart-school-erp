export type FormFieldRule = {
  key: string
  label: string
  type?: string
  required?: boolean
  min?: number
  max?: number
  maxLength?: number
}

export type FormValidationResult = {
  valid: boolean
  errors: Record<string, string>
  firstError: string
}

export function validateFormValues(
  fields: FormFieldRule[],
  values: Record<string, unknown>,
): FormValidationResult {
  const errors: Record<string, string> = {}

  for (const field of fields) {
    const raw = values[field.key]
    const value = raw == null ? '' : String(raw).trim()

    if (field.required && !value) {
      errors[field.key] = `${field.label} is required.`
      continue
    }
    if (!value) continue

    if (field.type === 'number') {
      const number = Number(value)
      if (!Number.isFinite(number)) {
        errors[field.key] = `${field.label} must be a valid number.`
        continue
      }
      if (field.min !== undefined && number < field.min) {
        errors[field.key] = `${field.label} must be at least ${field.min}.`
      } else if (field.max !== undefined && number > field.max) {
        errors[field.key] = `${field.label} must be no more than ${field.max}.`
      } else if (number < 0) {
        errors[field.key] = `${field.label} cannot be negative.`
      }
    }

    if (field.type === 'email' && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value)) {
      errors[field.key] = `${field.label} must be a valid email address.`
    }
    if (field.maxLength !== undefined && value.length > field.maxLength) {
      errors[field.key] = `${field.label} must be ${field.maxLength} characters or fewer.`
    }
  }

  const starts = values.starts_on == null ? '' : String(values.starts_on)
  const ends = values.ends_on == null ? '' : String(values.ends_on)
  if (starts && ends && ends < starts) {
    errors.ends_on = 'End date must be on or after the start date.'
  }

  const firstError = Object.values(errors)[0] ?? ''
  return { valid: Object.keys(errors).length === 0, errors, firstError }
}
