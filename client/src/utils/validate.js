/**
 * Shared validation utilities — single source of truth for all forms.
 */

// RFC 5322-compliant email regex (handles gmail, company domains, etc.)
const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

// Enhanced Gmail specific validation (supports + aliases and dots)
const GMAIL_RE = /^[a-zA-Z0-9]+([.+][a-zA-Z0-9]+)*@gmail\.com$/;

// Phone: optional, but if provided must be at least 7 digits (allows +, spaces, dashes, parens)
const PHONE_RE = /^[+]?[\d\s\-().]{7,20}$/;

// Serial number: alphanumeric + hyphens/underscores/spaces, 2–50 chars
const SERIAL_RE = /^[A-Za-z0-9\-_/ ]{2,50}$/;

// Password strength patterns
const PASSWORD_PATTERNS = {
  hasUpper: /[A-Z]/,
  hasLower: /[a-z]/,
  hasNumber: /[0-9]/,
  hasSpecial: /[!@#$%^&*(),.?":{}|<>]/,
  minLength: 6,
  maxLength: 128
};

/** today's date string yyyy-mm-dd (local) */
export function today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isValidEmail(email) {
  const trimmedEmail = String(email).trim().toLowerCase();
  if (!EMAIL_RE.test(trimmedEmail)) return false;
  
  // Additional Gmail validation for common patterns
  if (trimmedEmail.endsWith('@gmail.com')) {
    return GMAIL_RE.test(trimmedEmail);
  }
  
  return true;
}

export function isValidPhone(phone) {
  if (!phone || !phone.trim()) return true; // optional field
  return PHONE_RE.test(phone.trim());
}

export function isValidSerial(serial) {
  return SERIAL_RE.test(String(serial).trim());
}

/** name: letters, spaces, hyphens, apostrophes — no numbers, enhanced validation */
export function isValidName(name) {
  const trimmed = String(name).trim();
  if (trimmed.length < 2 || trimmed.length > 50) return false;
  if (!/^[A-Za-z\s'\-]+$/.test(trimmed)) return false;
  // No consecutive spaces, no leading/trailing spaces in the trimmed name
  if (/\s{2,}/.test(trimmed)) return false;
  return true;
}

/** Enhanced password validation */
export function validatePassword(password) {
  const errors = [];
  
  if (!password) {
    errors.push('Password is required');
    return errors;
  }
  
  if (password.length < PASSWORD_PATTERNS.minLength) {
    errors.push(`Password must be at least ${PASSWORD_PATTERNS.minLength} characters`);
  }
  
  if (password.length > PASSWORD_PATTERNS.maxLength) {
    errors.push(`Password is too long (max ${PASSWORD_PATTERNS.maxLength} characters)`);
  }
  
  if (!PASSWORD_PATTERNS.hasLower.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!PASSWORD_PATTERNS.hasUpper.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!PASSWORD_PATTERNS.hasNumber.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (!PASSWORD_PATTERNS.hasSpecial.test(password)) {
    errors.push('Password must contain at least one special character');
  }
  
  return errors;
}

/** Get password strength score (0-5) */
export function getPasswordStrength(password) {
  if (!password) return 0;
  
  let score = 0;
  
  if (password.length >= PASSWORD_PATTERNS.minLength) score++;
  if (password.length >= 10) score++;
  if (PASSWORD_PATTERNS.hasLower.test(password)) score++;
  if (PASSWORD_PATTERNS.hasUpper.test(password)) score++;
  if (PASSWORD_PATTERNS.hasNumber.test(password)) score++;
  if (PASSWORD_PATTERNS.hasSpecial.test(password)) score++;
  
  return Math.min(5, score);
}

/** Validate a date string is a valid calendar date */
export function isValidDate(dateStr) {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  return !isNaN(d.getTime());
}

/** date must be today or earlier */
export function isPastOrToday(dateStr) {
  if (!isValidDate(dateStr)) return false;
  return dateStr <= today();
}

/** date must be strictly in the future (after today) */
export function isFuture(dateStr) {
  if (!isValidDate(dateStr)) return false;
  return dateStr > today();
}

/** date must be today or later */
export function isTodayOrFuture(dateStr) {
  if (!isValidDate(dateStr)) return false;
  return dateStr >= today();
}

/** Validate date range - start date must be before or equal to end date */
export function isValidDateRange(startDate, endDate) {
  if (!isValidDate(startDate) || !isValidDate(endDate)) return false;
  return startDate <= endDate;
}

/** Validate installation date logic - can't be in future, and if expiry exists, must be before expiry */
export function validateInstallationDate(installDate, expiryDate = null) {
  const errors = [];
  
  if (!installDate) {
    errors.push('Installation date is required');
    return errors;
  }
  
  if (!isValidDate(installDate)) {
    errors.push('Enter a valid installation date');
    return errors;
  }
  
  if (!isPastOrToday(installDate)) {
    errors.push('Installation date cannot be in the future');
  }
  
  if (expiryDate && isValidDate(expiryDate) && installDate >= expiryDate) {
    errors.push('Installation date must be before the expiry date');
  }
  
  return errors;
}

/** Validate expiry date logic - must be in future, must be after installation date */
export function validateExpiryDate(expiryDate, installDate = null) {
  const errors = [];
  
  if (!expiryDate) {
    errors.push('Expiry date is required');
    return errors;
  }
  
  if (!isValidDate(expiryDate)) {
    errors.push('Enter a valid expiry date');
    return errors;
  }
  
  if (!isFuture(expiryDate)) {
    errors.push('Expiry date must be in the future');
  }
  
  if (installDate && isValidDate(installDate) && expiryDate <= installDate) {
    errors.push('Expiry date must be after the installation date');
  }
  
  return errors;
}

// ─── Domain-specific validators ───────────────────────────────────────────

/**
 * Validate registration form fields with enhanced validation.
 * Returns an errors object; empty = valid.
 */
export function validateRegisterForm(form) {
  const e = {};

  if (!form.firstName?.trim()) {
    e.firstName = 'First name is required';
  } else if (!isValidName(form.firstName)) {
    e.firstName = 'First name must be 2–50 letters only (no numbers or special characters)';
  }

  if (!form.lastName?.trim()) {
    e.lastName = 'Last name is required';
  } else if (!isValidName(form.lastName)) {
    e.lastName = 'Last name must be 2–50 letters only (no numbers or special characters)';
  }

  if (!form.email?.trim()) {
    e.email = 'Email address is required';
  } else if (!isValidEmail(form.email)) {
    e.email = 'Enter a valid email address (e.g. user@gmail.com or user@company.com)';
  }

  // Enhanced password validation
  const passwordErrors = validatePassword(form.password);
  if (passwordErrors.length > 0) {
    e.password = passwordErrors[0]; // Show first error
  }

  if (!form.confirmPassword) {
    e.confirmPassword = 'Please confirm your password';
  } else if (form.confirmPassword !== form.password) {
    e.confirmPassword = 'Passwords do not match';
  }

  return e;
}

/**
 * Validate profile update form.
 */
export function validateProfileForm(form) {
  const e = {};

  if (!form.firstName?.trim()) {
    e.firstName = 'First name is required';
  } else if (!isValidName(form.firstName)) {
    e.firstName = 'First name must be 2–50 letters (no numbers or special chars)';
  }

  if (!form.lastName?.trim()) {
    e.lastName = 'Last name is required';
  } else if (!isValidName(form.lastName)) {
    e.lastName = 'Last name must be 2–50 letters (no numbers or special chars)';
  }

  if (!form.email?.trim()) {
    e.email = 'Email address is required';
  } else if (!isValidEmail(form.email)) {
    e.email = 'Enter a valid email address (e.g. user@gmail.com)';
  }

  return e;
}

/**
 * Validate change-password form with enhanced security.
 */
export function validateChangePasswordForm(form) {
  const e = {};

  if (!form.currentPassword) {
    e.currentPassword = 'Current password is required';
  }

  // Enhanced password validation for new password
  const passwordErrors = validatePassword(form.newPassword);
  if (passwordErrors.length > 0) {
    e.newPassword = passwordErrors[0]; // Show first error
  } else if (form.newPassword === form.currentPassword) {
    e.newPassword = 'New password must be different from your current password';
  }

  if (!form.confirmPassword) {
    e.confirmPassword = 'Please confirm your new password';
  } else if (form.confirmPassword !== form.newPassword) {
    e.confirmPassword = 'Passwords do not match';
  }

  return e;
}

/**
 * Validate company form.
 */
export function validateCompanyForm(form, isEditing = false) {
  const e = {};

  if (!form.name?.trim()) {
    e.name = 'Company name is required';
  } else if (form.name.trim().length < 2) {
    e.name = 'Company name must be at least 2 characters';
  } else if (form.name.trim().length > 100) {
    e.name = 'Company name is too long (max 100 characters)';
  }

  if (!isEditing) {
    if (!form.registrationId?.trim()) {
      e.registrationId = 'Registration ID is required';
    } else if (!/^[A-Za-z0-9\-_]{2,30}$/.test(form.registrationId.trim())) {
      e.registrationId = 'Registration ID: 2–30 alphanumeric characters, hyphens or underscores only';
    }
  }

  if (!form.contactEmail?.trim()) {
    e.contactEmail = 'Contact email is required';
  } else if (!isValidEmail(form.contactEmail)) {
    e.contactEmail = 'Enter a valid email address (e.g. contact@company.com)';
  }

  if (form.phone && !isValidPhone(form.phone)) {
    e.phone = 'Enter a valid phone number (e.g. +1 234 567 8900)';
  }

  if (form.address && form.address.trim().length > 200) {
    e.address = 'Address is too long (max 200 characters)';
  }

  return e;
}

/**
 * Validate extinguisher form with enhanced date logic.
 */
export function validateExtinguisherForm(form, isEditing = false) {
  const e = {};

  if (!isEditing && !form.companyId) {
    e.companyId = 'Please select a company';
  }

  if (!form.serialNumber?.trim()) {
    e.serialNumber = 'Serial number is required';
  } else if (!isValidSerial(form.serialNumber)) {
    e.serialNumber = 'Serial number: 2–50 alphanumeric chars, hyphens, underscores or spaces';
  }

  if (!form.location?.trim()) {
    e.location = 'Location is required';
  } else if (form.location.trim().length < 3) {
    e.location = 'Location must be at least 3 characters';
  } else if (form.location.trim().length > 100) {
    e.location = 'Location is too long (max 100 characters)';
  }

  if (!form.size) {
    e.size = 'Size is required';
  }

  // Enhanced installation date validation
  const installErrors = validateInstallationDate(form.installationDate, form.expiryDate);
  if (installErrors.length > 0) {
    e.installationDate = installErrors[0];
  }

  // Enhanced expiry date validation  
  const expiryErrors = validateExpiryDate(form.expiryDate, form.installationDate);
  if (expiryErrors.length > 0) {
    e.expiryDate = expiryErrors[0];
  }

  // Last inspection date: optional, but if provided must be today or earlier
  if (form.lastInspectionDate) {
    if (!isValidDate(form.lastInspectionDate)) {
      e.lastInspectionDate = 'Enter a valid date';
    } else if (!isPastOrToday(form.lastInspectionDate)) {
      e.lastInspectionDate = 'Last inspection date cannot be in the future';
    } else if (form.installationDate && isValidDate(form.installationDate) && form.lastInspectionDate < form.installationDate) {
      e.lastInspectionDate = 'Last inspection cannot be before the installation date';
    }
  }

  return e;
}

/**
 * Validate inspection scheduling form with enhanced date validation.
 */
export function validateInspectionForm(form, isEditing = false) {
  const e = {};

  if (!isEditing && !form.extinguisherId) {
    e.extinguisherId = 'Please select an extinguisher';
  }

  if (!form.scheduledDate) {
    e.scheduledDate = 'Scheduled date is required';
  } else if (!isValidDate(form.scheduledDate)) {
    e.scheduledDate = 'Enter a valid date';
  } else if (!isTodayOrFuture(form.scheduledDate)) {
    e.scheduledDate = 'Scheduled date cannot be in the past';
  }

  if (!form.scheduledTime) {
    e.scheduledTime = 'Scheduled time is required';
  } else if (!/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(form.scheduledTime)) {
    e.scheduledTime = 'Enter a valid time in HH:MM format (24-hour)';
  }

  // If scheduling for today, check that time is not in the past
  if (form.scheduledDate === today() && form.scheduledTime) {
    const now = new Date();
    const [hours, minutes] = form.scheduledTime.split(':').map(Number);
    const scheduledDateTime = new Date();
    scheduledDateTime.setHours(hours, minutes, 0, 0);
    
    if (scheduledDateTime <= now) {
      e.scheduledTime = 'Scheduled time cannot be in the past for today\'s date';
    }
  }

  if (form.notes && form.notes.length > 500) {
    e.notes = 'Notes are too long (max 500 characters)';
  }

  return e;
}

/**
 * Validate maintenance log form with enhanced validation.
 */
export function validateMaintenanceForm(form, isEditing = false) {
  const e = {};

  if (!isEditing && !form.extinguisherId) {
    e.extinguisherId = 'Please select an extinguisher';
  }

  if (!form.actionTaken?.trim()) {
    e.actionTaken = 'Action taken is required';
  } else if (form.actionTaken.trim().length < 10) {
    e.actionTaken = 'Please describe the action in at least 10 characters';
  } else if (form.actionTaken.trim().length > 1000) {
    e.actionTaken = 'Too long (max 1000 characters)';
  }

  if (!form.conditionsNoted?.trim()) {
    e.conditionsNoted = 'Conditions noted is required';
  } else if (form.conditionsNoted.trim().length < 10) {
    e.conditionsNoted = 'Please describe conditions in at least 10 characters';
  } else if (form.conditionsNoted.trim().length > 1000) {
    e.conditionsNoted = 'Too long (max 1000 characters)';
  }

  if (!form.dateOfAction) {
    e.dateOfAction = 'Date of action is required';
  } else if (!isValidDate(form.dateOfAction)) {
    e.dateOfAction = 'Enter a valid date';
  } else if (!isPastOrToday(form.dateOfAction)) {
    e.dateOfAction = 'Date of action cannot be in the future';
  }

  if (!form.status) {
    e.status = 'Result / status is required';
  }

  return e;
}

/**
 * Validate admin create-user form with enhanced validation.
 */
export function validateAdminCreateUserForm(form) {
  const e = {};

  if (!form.firstName?.trim()) {
    e.firstName = 'First name is required';
  } else if (!isValidName(form.firstName)) {
    e.firstName = 'First name must be 2–50 letters only';
  }

  if (!form.lastName?.trim()) {
    e.lastName = 'Last name is required';
  } else if (!isValidName(form.lastName)) {
    e.lastName = 'Last name must be 2–50 letters only';
  }

  if (!form.email?.trim()) {
    e.email = 'Email address is required';
  } else if (!isValidEmail(form.email)) {
    e.email = 'Enter a valid email address (e.g. user@gmail.com or user@company.com)';
  }

  // Enhanced password validation for admin-created accounts
  const passwordErrors = validatePassword(form.password);
  if (passwordErrors.length > 0) {
    e.password = passwordErrors[0]; // Show first error
  }

  if (!form.confirmPassword) {
    e.confirmPassword = 'Please confirm the password';
  } else if (form.confirmPassword !== form.password) {
    e.confirmPassword = 'Passwords do not match';
  }

  if (!form.role) {
    e.role = 'Role is required';
  } else if (!['admin', 'inspector', 'user'].includes(form.role)) {
    e.role = 'Invalid role selected';
  }

  return e;
}
