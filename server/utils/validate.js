/**
 * Backend validation utilities - single source of truth for all server-side validation
 */

// RFC 5322-compliant email regex (handles gmail, company domains, etc.)
const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

// Phone: optional, but if provided must be at least 7 digits (allows +, spaces, dashes, parens)
const PHONE_RE = /^[+]?[\d\s\-().]{7,20}$/;

// Serial number: alphanumeric + hyphens/underscores/spaces, 2–50 chars
const SERIAL_RE = /^[A-Za-z0-9\-_/ ]{2,50}$/;

/** today's date string yyyy-mm-dd (local) */
export function today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isValidEmail(email) {
  return EMAIL_RE.test(String(email).trim().toLowerCase());
}

export function isValidPhone(phone) {
  if (!phone || !phone.trim()) return true; // optional field
  return PHONE_RE.test(phone.trim());
}

export function isValidSerial(serial) {
  return SERIAL_RE.test(String(serial).trim());
}

/** name: letters, spaces, hyphens, apostrophes — no numbers */
export function isValidName(name) {
  return /^[A-Za-z\s'\-]{2,50}$/.test(String(name).trim());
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

// ─── Domain-specific validators ───────────────────────────────────────────

/**
 * Validate user registration/creation data
 */
export function validateUserData(data, isCreate = true) {
  const errors = {};

  // First name validation
  if (!data.firstName?.trim()) {
    errors.firstName = 'First name is required';
  } else if (!isValidName(data.firstName)) {
    errors.firstName = 'First name must be 2–50 letters (no numbers or special chars)';
  }

  // Last name validation
  if (!data.lastName?.trim()) {
    errors.lastName = 'Last name is required';
  } else if (!isValidName(data.lastName)) {
    errors.lastName = 'Last name must be 2–50 letters (no numbers or special chars)';
  }

  // Email validation
  if (!data.email?.trim()) {
    errors.email = 'Email address is required';
  } else if (!isValidEmail(data.email)) {
    errors.email = 'Enter a valid email address (e.g. user@gmail.com)';
  }

  // Password validation (only for create operations)
  if (isCreate) {
    if (!data.password) {
      errors.password = 'Password is required';
    } else if (data.password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    } else if (data.password.length > 128) {
      errors.password = 'Password is too long (max 128 characters)';
    }
  }

  // Role validation
  if (data.role && !['admin', 'inspector', 'user'].includes(data.role)) {
    errors.role = 'Role must be admin, inspector, or user';
  }

  return errors;
}

/**
 * Validate password change data
 */
export function validatePasswordChange(data) {
  const errors = {};

  if (!data.currentPassword) {
    errors.currentPassword = 'Current password is required';
  }

  if (!data.newPassword) {
    errors.newPassword = 'New password is required';
  } else if (data.newPassword.length < 6) {
    errors.newPassword = 'New password must be at least 6 characters';
  } else if (data.newPassword.length > 128) {
    errors.newPassword = 'Password is too long (max 128 characters)';
  } else if (data.newPassword === data.currentPassword) {
    errors.newPassword = 'New password must be different from current password';
  }

  return errors;
}

/**
 * Validate company data
 */
export function validateCompanyData(data, isEdit = false) {
  const errors = {};

  // Name validation
  if (!data.name?.trim()) {
    errors.name = 'Company name is required';
  } else if (data.name.trim().length < 2) {
    errors.name = 'Company name must be at least 2 characters';
  } else if (data.name.trim().length > 100) {
    errors.name = 'Company name is too long (max 100 characters)';
  }

  // Registration ID validation (not required for edits)
  if (!isEdit) {
    if (!data.registrationId?.trim()) {
      errors.registrationId = 'Registration ID is required';
    } else if (!/^[A-Za-z0-9\-_]{2,30}$/.test(data.registrationId.trim())) {
      errors.registrationId = 'Registration ID: 2–30 alphanumeric characters, hyphens or underscores only';
    }
  }

  // Contact email validation
  if (!data.contactEmail?.trim()) {
    errors.contactEmail = 'Contact email is required';
  } else if (!isValidEmail(data.contactEmail)) {
    errors.contactEmail = 'Enter a valid email address (e.g. contact@company.com)';
  }

  // Phone validation (optional)
  if (data.phone && !isValidPhone(data.phone)) {
    errors.phone = 'Enter a valid phone number (e.g. +1 234 567 8900)';
  }

  // Address validation (optional, but limit length)
  if (data.address && data.address.trim().length > 200) {
    errors.address = 'Address is too long (max 200 characters)';
  }

  return errors;
}

/**
 * Validate fire extinguisher data
 */
export function validateExtinguisherData(data, isEdit = false) {
  const errors = {};
  const todayStr = today();

  // Company ID validation (not required for edits)
  if (!isEdit && !data.companyId) {
    errors.companyId = 'Company is required';
  }

  // Serial number validation
  if (!data.serialNumber?.trim()) {
    errors.serialNumber = 'Serial number is required';
  } else if (!isValidSerial(data.serialNumber)) {
    errors.serialNumber = 'Serial number: 2–50 alphanumeric chars, hyphens, underscores or spaces';
  }

  // Location validation
  if (!data.location?.trim()) {
    errors.location = 'Location is required';
  } else if (data.location.trim().length < 3) {
    errors.location = 'Location must be at least 3 characters';
  } else if (data.location.trim().length > 100) {
    errors.location = 'Location is too long (max 100 characters)';
  }

  // Type validation
  if (!data.type) {
    errors.type = 'Type is required';
  } else if (!['Water', 'CO2', 'Foam', 'Dry Chemical'].includes(data.type)) {
    errors.type = 'Type must be Water, CO2, Foam, or Dry Chemical';
  }

  // Size validation
  if (!data.size) {
    errors.size = 'Size is required';
  }

  // Installation date validation
  if (!data.installationDate) {
    errors.installationDate = 'Installation date is required';
  } else if (!isValidDate(data.installationDate)) {
    errors.installationDate = 'Enter a valid date';
  } else if (data.installationDate > todayStr) {
    errors.installationDate = 'Installation date cannot be in the future';
  }

  // Expiry date validation
  if (!data.expiryDate) {
    errors.expiryDate = 'Expiry date is required';
  } else if (!isValidDate(data.expiryDate)) {
    errors.expiryDate = 'Enter a valid date';
  } else if (data.expiryDate <= todayStr) {
    errors.expiryDate = 'Expiry date must be in the future';
  } else if (data.installationDate && data.expiryDate <= data.installationDate) {
    errors.expiryDate = 'Expiry date must be after the installation date';
  }

  // Last inspection date validation (optional)
  if (data.lastInspectionDate) {
    if (!isValidDate(data.lastInspectionDate)) {
      errors.lastInspectionDate = 'Enter a valid date';
    } else if (data.lastInspectionDate > todayStr) {
      errors.lastInspectionDate = 'Last inspection date cannot be in the future';
    } else if (data.installationDate && data.lastInspectionDate < data.installationDate) {
      errors.lastInspectionDate = 'Last inspection cannot be before the installation date';
    }
  }

  return errors;
}

/**
 * Validate inspection scheduling data
 */
export function validateInspectionData(data, isEdit = false) {
  const errors = {};
  const todayStr = today();

  // Extinguisher ID validation (not required for edits)
  if (!isEdit && !data.extinguisherId) {
    errors.extinguisherId = 'Extinguisher is required';
  }

  // Scheduled date validation
  if (!data.scheduledDate) {
    errors.scheduledDate = 'Scheduled date is required';
  } else if (!isValidDate(data.scheduledDate)) {
    errors.scheduledDate = 'Enter a valid date';
  } else if (data.scheduledDate < todayStr) {
    errors.scheduledDate = 'Scheduled date cannot be in the past';
  }

  // Scheduled time validation
  if (!data.scheduledTime) {
    errors.scheduledTime = 'Scheduled time is required';
  } else if (!/^\d{2}:\d{2}$/.test(data.scheduledTime)) {
    errors.scheduledTime = 'Enter a valid time in HH:MM format';
  }

  // Notes validation (optional, but limit length)
  if (data.notes && data.notes.length > 500) {
    errors.notes = 'Notes are too long (max 500 characters)';
  }

  return errors;
}

/**
 * Validate maintenance log data
 */
export function validateMaintenanceData(data, isEdit = false) {
  const errors = {};
  const todayStr = today();

  // Extinguisher ID validation (not required for edits)
  if (!isEdit && !data.extinguisherId) {
    errors.extinguisherId = 'Extinguisher is required';
  }

  // Action taken validation
  if (!data.actionTaken?.trim()) {
    errors.actionTaken = 'Action taken is required';
  } else if (data.actionTaken.trim().length < 10) {
    errors.actionTaken = 'Please describe the action in at least 10 characters';
  } else if (data.actionTaken.trim().length > 1000) {
    errors.actionTaken = 'Too long (max 1000 characters)';
  }

  // Conditions noted validation
  if (!data.conditionsNoted?.trim()) {
    errors.conditionsNoted = 'Conditions noted is required';
  } else if (data.conditionsNoted.trim().length < 10) {
    errors.conditionsNoted = 'Please describe conditions in at least 10 characters';
  } else if (data.conditionsNoted.trim().length > 1000) {
    errors.conditionsNoted = 'Too long (max 1000 characters)';
  }

  // Date of action validation
  if (!data.dateOfAction) {
    errors.dateOfAction = 'Date of action is required';
  } else if (!isValidDate(data.dateOfAction)) {
    errors.dateOfAction = 'Enter a valid date';
  } else if (data.dateOfAction > todayStr) {
    errors.dateOfAction = 'Date of action cannot be in the future';
  }

  // Status validation
  if (!data.status) {
    errors.status = 'Result / status is required';
  } else if (!['Completed', 'Needs Follow-up', 'Failed'].includes(data.status)) {
    errors.status = 'Status must be Completed, Needs Follow-up, or Failed';
  }

  return errors;
}

/**
 * Helper function to check if validation has errors
 */
export function hasValidationErrors(errors) {
  return Object.keys(errors).length > 0;
}

/**
 * Create a validation middleware that returns a 400 response with errors
 */
export function createValidationMiddleware(validationFn, ...validationArgs) {
  return (req, res, next) => {
    const errors = validationFn(req.body, ...validationArgs);
    if (hasValidationErrors(errors)) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors 
      });
    }
    next();
  };
}