const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(email) {
  const value = (email || '').trim();
  if (!value) return 'Email address is required.';
  if (!EMAIL_REGEX.test(value)) return 'Enter a valid email address.';
  return '';
}

export function validatePassword(password, { minLength = 8 } = {}) {
  const value = password || '';
  if (!value) return 'Password is required.';
  if (value.length < minLength) {
    return `Password must be at least ${minLength} characters.`;
  }
  return '';
}

export function validateRequired(value, label) {
  if (!(value || '').trim()) {
    return `${label} is required.`;
  }
  return '';
}

export function validateConfirmPassword(password, confirmPassword) {
  if (!confirmPassword) return 'Please confirm your password.';
  if (password !== confirmPassword) return 'Passwords do not match.';
  return '';
}

export function validateProfileFields({ fullName, homeCurrency, preferredLanguage }) {
  const errors = {};
  const nameError = validateRequired(fullName, 'Full name');
  if (nameError) errors.fullName = nameError;

  const currencyError = validateRequired(homeCurrency, 'Home currency');
  if (currencyError) errors.homeCurrency = currencyError;

  const languageError = validateRequired(preferredLanguage, 'Preferred language');
  if (languageError) errors.preferredLanguage = languageError;

  return errors;
}
