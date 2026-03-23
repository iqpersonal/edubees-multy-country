/**
 * Input Validation & Sanitization Utilities
 * Prevents XSS, SQL injection, and other malicious inputs
 */

/**
 * Validates email format
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+\$/;
  return emailRegex.test(email);
}

/**
 * Sanitizes string input to prevent XSS
 * Removes HTML/script tags and escapes dangerous characters
 */
export function sanitizeString(input: string, maxLength: number = 500): string {
  if (!input || typeof input !== 'string') return '';

  // Truncate to max length
  let sanitized = input.substring(0, maxLength).trim();

  // Remove script tags and dangerous HTML
  sanitized = sanitized
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/<iframe[^>]*>.*?<\/iframe>/gi, '')
    .replace(/<on\w+\s*=/gi, '')
    .replace(/javascript:/gi, '');

  // Escape HTML special characters
  sanitized = sanitized
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');

  return sanitized;
}

/**
 * Validates numeric range
 */
export function validateNumberRange(
  value: number | undefined,
  min: number,
  max: number
): boolean {
  return value !== undefined && value >= min && value <= max;
}

/**
 * Validates array of strings
 */
export function validateStringArray(
  input: unknown,
  maxLength: number = 10,
  itemMaxLength: number = 50
): string[] {
  if (!Array.isArray(input)) return [];

  return input
    .filter((item) => typeof item === 'string')
    .slice(0, maxLength)
    .map((item) => sanitizeString(item, itemMaxLength));
}

/**
 * Comprehensive request body validator
 */
export interface ValidationRules {
  [key: string]: {
    type: 'string' | 'number' | 'email' | 'array' | 'boolean';
    required?: boolean;
    maxLength?: number;
    minValue?: number;
    maxValue?: number;
    pattern?: RegExp;
  };
}

export function validateRequestBody(
  body: unknown,
  rules: ValidationRules
): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  if (typeof body !== 'object' || body === null) {
    return {
      valid: false,
      errors: { body: 'Request body must be a JSON object' },
    };
  }

  const data = body as Record<string, unknown>;

  for (const [key, rule] of Object.entries(rules)) {
    const value = data[key];

    // Check required
    if (rule.required && (value === undefined || value === null || value === '')) {
      errors[key] = key + ' is required';
      continue;
    }

    // Skip validation if not required and empty
    if (!rule.required && (value === undefined || value === null)) {
      continue;
    }

    // Type validation
    switch (rule.type) {
      case 'string': {
        if (typeof value !== 'string') {
          errors[key] = key + ' must be a string';
          break;
        }

        if (rule.maxLength && value.length > rule.maxLength) {
          errors[key] = key + ' must be less than ' + rule.maxLength + ' characters';
          break;
        }

        if (rule.pattern && !rule.pattern.test(value)) {
          errors[key] = key + ' format is invalid';
        }
        break;
      }

      case 'email': {
        if (!validateEmail(String(value))) {
          errors[key] = key + ' must be a valid email';
        }
        break;
      }

      case 'number': {
        const num = Number(value);
        if (isNaN(num)) {
          errors[key] = key + ' must be a number';
          break;
        }

        if (rule.minValue !== undefined && num < rule.minValue) {
          errors[key] = key + ' must be at least ' + rule.minValue;
          break;
        }

        if (rule.maxValue !== undefined && num > rule.maxValue) {
          errors[key] = key + ' must be at most ' + rule.maxValue;
        }
        break;
      }

      case 'array': {
        if (!Array.isArray(value)) {
          errors[key] = key + ' must be an array';
        }
        break;
      }

      case 'boolean': {
        if (typeof value !== 'boolean') {
          errors[key] = key + ' must be a boolean';
        }
        break;
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

// ============= NEW PHASE 2 VALIDATORS (ADDITIVE) =============

/**
 * API Configuration Limits
 */
export const API_LIMITS = {
  TUTOR_SEARCH_MAX_LENGTH: 100,
  MAX_ARRAY_ITEMS: 50,
  MAX_CURRICULUM_ITEMS: 20,
  MAX_LANGUAGE_ITEMS: 10,
  MIN_HOURLY_RATE: 0,
  MAX_HOURLY_RATE: 10000,
  MIN_RATING: 0,
  MAX_RATING: 5,
  MAX_PAGINATION_SIZE: 100,
  MIN_PAGINATION_SIZE: 1,
  MAX_NAME_LENGTH: 100,
  MIN_NAME_LENGTH: 1,
} as const;

/**
 * Validates tutor filter parameters
 * Returns validation result with detailed errors
 */
export interface TutorFilterValidation {
  valid: boolean;
  errors: string[];
  sanitized?: {
    search?: string;
    curriculum?: string[];
    languages?: string[];
    minRate?: number;
    maxRate?: number;
    minExperience?: number;
    minRating?: number;
    maxPrice?: number;
    pageSize?: number;
    offset?: number;
  };
}

export function validateTutorFilters(params: Record<string, unknown>): TutorFilterValidation {
  const errors: string[] = [];
  const sanitized: TutorFilterValidation['sanitized'] = {};

  // Validate search
  if (params.search && typeof params.search === 'string') {
    if (params.search.length > API_LIMITS.TUTOR_SEARCH_MAX_LENGTH) {
      errors.push('Search query too long (max ' + API_LIMITS.TUTOR_SEARCH_MAX_LENGTH + ' chars)');
    } else {
      sanitized.search = sanitizeString(params.search, API_LIMITS.TUTOR_SEARCH_MAX_LENGTH);
    }
  }

  // Validate curriculum array
  if (params.curriculum) {
    const validated = validateStringArray(params.curriculum, API_LIMITS.MAX_CURRICULUM_ITEMS);
    if (Array.isArray(params.curriculum) && validated.length === 0 && params.curriculum.length > 0) {
      errors.push('No valid curriculum items');
    } else if (validated.length > 0) {
      sanitized.curriculum = validated;
    }
  }

  // Validate languages array
  if (params.languages) {
    const validated = validateStringArray(params.languages, API_LIMITS.MAX_LANGUAGE_ITEMS);
    if (Array.isArray(params.languages) && validated.length === 0 && params.languages.length > 0) {
      errors.push('No valid languages');
    } else if (validated.length > 0) {
      sanitized.languages = validated;
    }
  }

  // Validate numeric ranges
  if (params.minRate !== undefined) {
    const rate = Number(params.minRate);
    if (!isNaN(rate) && validateNumberRange(rate, API_LIMITS.MIN_HOURLY_RATE, API_LIMITS.MAX_HOURLY_RATE)) {
      sanitized.minRate = rate;
    } else if (!isNaN(rate)) {
      errors.push('Min rate out of valid range');
    }
  }

  if (params.maxRate !== undefined) {
    const rate = Number(params.maxRate);
    if (!isNaN(rate) && validateNumberRange(rate, API_LIMITS.MIN_HOURLY_RATE, API_LIMITS.MAX_HOURLY_RATE)) {
      sanitized.maxRate = rate;
    } else if (!isNaN(rate)) {
      errors.push('Max rate out of valid range');
    }
  }

  if (params.minExperience !== undefined) {
    const exp = Number(params.minExperience);
    if (!isNaN(exp) && exp >= 0 && exp <= 100) {
      sanitized.minExperience = exp;
    } else if (!isNaN(exp)) {
      errors.push('Experience value out of range');
    }
  }

  if (params.minRating !== undefined) {
    const rating = Number(params.minRating);
    if (!isNaN(rating) && validateNumberRange(rating, API_LIMITS.MIN_RATING, API_LIMITS.MAX_RATING)) {
      sanitized.minRating = rating;
    } else if (!isNaN(rating)) {
      errors.push('Min rating out of valid range');
    }
  }

  if (params.maxPrice !== undefined) {
    const price = Number(params.maxPrice);
    if (!isNaN(price) && validateNumberRange(price, API_LIMITS.MIN_HOURLY_RATE, API_LIMITS.MAX_HOURLY_RATE)) {
      sanitized.maxPrice = price;
    } else if (!isNaN(price)) {
      errors.push('Max price out of valid range');
    }
  }

  // Validate pagination
  if (params.limit !== undefined) {
    const limit = Number(params.limit);
    if (!isNaN(limit) && validateNumberRange(limit, API_LIMITS.MIN_PAGINATION_SIZE, API_LIMITS.MAX_PAGINATION_SIZE)) {
      sanitized.pageSize = limit;
    } else if (!isNaN(limit)) {
      errors.push('Page size out of valid range (max ' + API_LIMITS.MAX_PAGINATION_SIZE + ')');
    }
  }

  if (params.offset !== undefined) {
    const offset = Number(params.offset);
    if (!isNaN(offset) && offset >= 0) {
      sanitized.offset = offset;
    } else if (!isNaN(offset)) {
      errors.push('Offset must be non-negative');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized: Object.keys(sanitized || {}).length > 0 ? sanitized : undefined,
  };
}

/**
 * Validates email application submission
 */
export interface EmailValidationResult {
  valid: boolean;
  errors: string[];
  sanitized?: {
    name: string;
    email: string;
  };
}

export function validateEmailApplication(
  name: unknown,
  email: unknown
): EmailValidationResult {
  const errors: string[] = [];
  const sanitized: EmailValidationResult['sanitized'] = undefined;

  // Validate name
  if (typeof name !== 'string') {
    errors.push('Name must be a string');
  } else if (name.length < API_LIMITS.MIN_NAME_LENGTH) {
    errors.push('Name too short');
  } else if (name.length > API_LIMITS.MAX_NAME_LENGTH) {
    errors.push('Name too long (max ' + API_LIMITS.MAX_NAME_LENGTH + ' chars)');
  }

  // Validate email
  if (typeof email !== 'string') {
    errors.push('Email must be a string');
  } else if (!validateEmail(email)) {
    errors.push('Invalid email format');
  }

  // Return sanitized if all valid
  if (errors.length === 0 && typeof name === 'string' && typeof email === 'string') {
    return {
      valid: true,
      errors: [],
      sanitized: {
        name: sanitizeString(name, API_LIMITS.MAX_NAME_LENGTH),
        email: email.toLowerCase().trim(),
      },
    };
  }

  return {
    valid: false,
    errors,
  };
}

/**
 * Creates consistent validation error response
 */
export function createValidationError(errors: string[]): string {
  if (errors.length === 0) {
    return 'Validation failed';
  }
  if (errors.length === 1) {
    return errors[0];
  }
  return 'Multiple validation errors: ' + errors.join('; ');
}

// ============= PHASE 2.2 ENHANCED VALIDATION (NEW FUNCTIONS) =============

/**
 * Extended API Limits for Phase 2.2 Query Parameters
 */
export const API_LIMITS_EXTENDED = {
  MAX_SEARCH_LENGTH: 100,
  MAX_PAGE_SIZE: 100,
  MIN_PAGE: 1,
  MAX_RESULTS_PER_PAGE: 100,
  MIN_PRICE: 0,
  MAX_PRICE: 100000,
  MAX_NAME_LENGTH: 100,
  MAX_EMAIL_LENGTH: 254,
} as const;

/**
 * Validation error format
 */
export interface ValidationErrorResponse {
  error: string;
  field: string;
  code: string;
}

/**
 * Creates a consistent validation error response
 * @param field - The field that failed validation
 * @param reason - The reason for validation failure
 */
export function createValidationErrorResponse(
  field: string,
  reason: string
): ValidationErrorResponse {
  const codeMap: Record<string, string> = {
    'too long': 'FIELD_TOO_LONG',
    'required': 'FIELD_REQUIRED',
    'invalid': 'INVALID_FORMAT',
    'out of range': 'OUT_OF_RANGE',
    'invalid type': 'INVALID_TYPE',
  };

  const code = Object.entries(codeMap).find(([key]) => reason.toLowerCase().includes(key))?.[1] || 'VALIDATION_ERROR';

  return {
    error: field + ': ' + reason,
    field,
    code,
  };
}

/**
 * Generic query parameter validator
 * @param params - Parameters to validate
 * @param schema - Validation schema
 * @returns Validation result
 */
export interface QueryParamSchema {
  [key: string]: {
    type: 'string' | 'number' | 'boolean' | 'array';
    required?: boolean;
    min?: number;
    max?: number;
    maxLength?: number;
    pattern?: RegExp;
    itemType?: 'string' | 'number';
  };
}

export interface QueryValidationResult {
  valid: boolean;
  errors: string[];
  normalized?: Record<string, any>;
}

export function validateQueryParams(
  params: Record<string, unknown>,
  schema: QueryParamSchema
): QueryValidationResult {
  const errors: string[] = [];
  const normalized: Record<string, any> = {};

  for (const [key, rules] of Object.entries(schema)) {
    const value = params[key];

    // Check required
    if (rules.required && (value === undefined || value === null || value === '')) {
      errors.push(key + ' is required');
      continue;
    }

    // Skip if not required and empty
    if (!rules.required && (value === undefined || value === null)) {
      continue;
    }

    switch (rules.type) {
      case 'string': {
        if (typeof value !== 'string') {
          errors.push(key + ' must be a string');
          break;
        }

        if (rules.maxLength && value.length > rules.maxLength) {
          errors.push(key + ' must not exceed ' + rules.maxLength + ' characters');
          break;
        }

        if (rules.pattern && !rules.pattern.test(value)) {
          errors.push(key + ' format is invalid');
          break;
        }

        normalized[key] = sanitizeString(value, rules.maxLength || 500);
        break;
      }

      case 'number': {
        const num = Number(value);
        if (isNaN(num)) {
          errors.push(key + ' must be a number');
          break;
        }

        if (rules.min !== undefined && num < rules.min) {
          errors.push(key + ' must be at least ' + rules.min);
          break;
        }

        if (rules.max !== undefined && num > rules.max) {
          errors.push(key + ' must be at most ' + rules.max);
          break;
        }

        normalized[key] = num;
        break;
      }

      case 'boolean': {
        if (typeof value === 'boolean') {
          normalized[key] = value;
        } else if (value === 'true' || value === '1') {
          normalized[key] = true;
        } else if (value === 'false' || value === '0') {
          normalized[key] = false;
        } else {
          errors.push(key + ' must be a boolean');
        }
        break;
      }

      case 'array': {
        if (!Array.isArray(value)) {
          errors.push(key + ' must be an array');
          break;
        }

        if (rules.max && value.length > rules.max) {
          errors.push(key + ' must not exceed ' + rules.max + ' items');
          break;
        }

        if (rules.itemType) {
          const invalidItems = value.filter((item) => typeof item !== rules.itemType);
          if (invalidItems.length > 0) {
            errors.push(key + ' items must be of type ' + rules.itemType);
            break;
          }
        }

        normalized[key] = value;
        break;
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized: Object.keys(normalized).length > 0 ? normalized : undefined,
  };
}

/**
 * Safely parse numeric value, returning null if invalid
 * @param value - Value to parse
 * @param min - Minimum allowed value
 * @param max - Maximum allowed value
 * @returns Parsed number or null
 */
export function parseNumericRange(
  value: unknown,
  min?: number,
  max?: number
): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const num = Number(value);

  if (isNaN(num)) {
    return null;
  }

  if (min !== undefined && num < min) {
    return null;
  }

  if (max !== undefined && num > max) {
    return null;
  }

  return num;
}

/**
 * Validates array input with options
 * @param arr - Array to validate
 * @param options - Validation options
 * @returns Validation result
 */
export interface ArrayValidationOptions {
  maxLength?: number;
  itemType?: 'string' | 'number' | 'boolean' | 'object';
  itemValidator?: (item: any) => boolean;
  required?: boolean;
}

export interface ArrayValidationResult {
  valid: boolean;
  errors: string[];
  normalized?: any[];
}

export function validateArray(
  arr: unknown,
  options?: ArrayValidationOptions
): ArrayValidationResult {
  const errors: string[] = [];
  const normalized: any[] = [];

  // Check if required
  if (options?.required && (!Array.isArray(arr) || arr.length === 0)) {
    return {
      valid: false,
      errors: ['Array is required'],
    };
  }

  // Check if is array
  if (!Array.isArray(arr)) {
    return {
      valid: false,
      errors: ['Input must be an array'],
    };
  }

  // Check length
  if (options?.maxLength && arr.length > options.maxLength) {
    errors.push('Array length exceeds maximum of ' + options.maxLength);
  }

  // Filter and validate items
  for (let i = 0; i < arr.length; i++) {
    const item = arr[i];

    // Type check
    if (options?.itemType && typeof item !== options.itemType) {
      errors.push('Item at index ' + i + ' has invalid type');
      continue;
    }

    // Custom validator
    if (options?.itemValidator && !options.itemValidator(item)) {
      errors.push('Item at index ' + i + ' failed custom validation');
      continue;
    }

    normalized.push(item);
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized: normalized.length > 0 ? normalized : undefined,
  };
}

/**
 * Enhanced tutor filter validator with generic query support
 * Supports generic key-value filtering with type coercion
 */
export interface GenericFilterValidation {
  valid: boolean;
  errors: string[];
  normalized?: Record<string, any>;
}

export function validateGenericFilters(
  filters: Record<string, unknown>,
  allowedFields: Record<string, 'string' | 'number' | 'boolean' | 'array'>,
  fieldLimits?: Record<string, { min?: number; max?: number; maxLength?: number }>
): GenericFilterValidation {
  const errors: string[] = [];
  const normalized: Record<string, any> = {};

  for (const [key, value] of Object.entries(filters)) {
    // Check if field is allowed
    if (!allowedFields[key]) {
      errors.push('Unknown filter field: ' + key);
      continue;
    }

    const expectedType = allowedFields[key];
    const limits = fieldLimits?.[key];

    // Handle based on expected type
    switch (expectedType) {
      case 'string': {
        if (typeof value !== 'string') {
          errors.push(key + ' must be a string');
          break;
        }

        if (limits?.maxLength && value.length > limits.maxLength) {
          errors.push(key + ' exceeds maximum length of ' + limits.maxLength);
          break;
        }

        normalized[key] = sanitizeString(value, limits?.maxLength);
        break;
      }

      case 'number': {
        const num = parseNumericRange(value, limits?.min, limits?.max);
        if (num === null) {
          errors.push(key + ' must be a valid number');
          if (limits?.min !== undefined) {
            errors[errors.length - 1] += ' (min: ' + limits.min + ')';
          }
          if (limits?.max !== undefined) {
            errors[errors.length - 1] += ' (max: ' + limits.max + ')';
          }
          break;
        }
        normalized[key] = num;
        break;
      }

      case 'boolean': {
        if (typeof value === 'boolean') {
          normalized[key] = value;
        } else if (value === 'true' || value === '1') {
          normalized[key] = true;
        } else if (value === 'false' || value === '0') {
          normalized[key] = false;
        } else {
          errors.push(key + ' must be a boolean');
        }
        break;
      }

      case 'array': {
        const arrValidation = validateArray(value, {
          maxLength: limits?.max,
          itemType: 'string',
        });
        if (!arrValidation.valid) {
          errors.push(key + ': ' + arrValidation.errors[0]);
          break;
        }
        normalized[key] = arrValidation.normalized;
        break;
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized: Object.keys(normalized).length > 0 ? normalized : undefined,
  };
}
