import type { LoginCredentials, RegistrationDetails } from '../services/authApi';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type FormErrors = Partial<Record<'name' | 'email' | 'password' | 'confirmPassword', string>>;

export function validateLogin(values: LoginCredentials): FormErrors {
  const errors: FormErrors = {};
  if (!emailPattern.test(values.email.trim())) errors.email = 'Enter a valid email address.';
  if (values.password.length < 6) errors.password = 'Password must be at least 6 characters.';
  return errors;
}

export function validateRegistration(values: RegistrationDetails & { confirmPassword: string }): FormErrors {
  const errors = validateLogin(values);
  if (!values.name.trim()) errors.name = 'Enter your name.';
  if (values.confirmPassword !== values.password) errors.confirmPassword = 'Passwords do not match.';
  return errors;
}
