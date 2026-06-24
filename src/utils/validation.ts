export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password: string): boolean => {
  // Password must be at least 6 characters
  return password.length >= 6;
};

export const validatePasswordStrength = (password: string): {
  score: number;
  message: string;
} => {
  let score = 0;
  let message = 'Weak';

  if (password.length >= 8) score++;
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  if (score <= 2) {
    message = 'Weak';
  } else if (score === 3) {
    message = 'Fair';
  } else if (score === 4) {
    message = 'Good';
  } else {
    message = 'Strong';
  }

  return { score, message };
};

export const validateConfirmPassword = (password: string, confirmPassword: string): boolean => {
  return password === confirmPassword;
};
