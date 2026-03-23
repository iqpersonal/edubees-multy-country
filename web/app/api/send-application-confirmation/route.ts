import nodemailer from 'nodemailer';
import { NextRequest, NextResponse } from 'next/server';
import { sanitizeString, validateEmail, checkRateLimit } from '@/lib/api/auth';
import { validateEmailApplication, createValidationError } from '@/lib/api/validation';
import { extractToken, verifyIdToken } from '@/lib/api/middleware';

// Email configuration validation
function validateEmailConfig(): { valid: boolean; error?: string } {
  const requiredVars = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'SMTP_FROM_EMAIL'];
  const missing = requiredVars.filter((v) => !process.env[v]);

  if (missing.length > 0) {
    return {
      valid: false,
      error: 'Email configuration incomplete: missing ' + missing.join(', '),
    };
  }

  return { valid: true };
}

export async function POST(request: NextRequest) {
  try {
    // PHASE 2.4.1: Require Firebase authentication
    const token = extractToken(request);
    const authContext = await verifyIdToken(token);

    if (!authContext.isAuthenticated) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // PHASE 2.4.5: Apply stricter rate limiting for email endpoint (5 req/min per user)
    const emailLimiter = checkRateLimit(request, 'default');
    if (emailLimiter.limited) {
      return emailLimiter.response!;
    }

    // Validate email configuration
    const configCheck = validateEmailConfig();
    if (!configCheck.valid) {
      console.error('Email config error:', configCheck.error);
      return NextResponse.json(
        { error: 'Email service unavailable' },
        { status: 503 }
      );
    }

    // Parse and validate request body
    let body: any;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON in request body' },
        { status: 400 }
      );
    }

    const { name, email } = body;

    // PHASE 2.4.2 & 2.4.3: Validate name and email with comprehensive validation
    const emailValidation = validateEmailApplication(name, email);
    if (!emailValidation.valid) {
      const errorMessage = createValidationError(emailValidation.errors);
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    const { name: sanitizedName, email: sanitizedEmail } = emailValidation.sanitized!;

    // PHASE 2.4.6: Log email sends for audit trail
    console.log('[Email Audit]', {
      userId: authContext.userId,
      userEmail: authContext.email,
      recipientEmail: sanitizedEmail,
      timestamp: new Date().toISOString(),
      action: 'application_confirmation_sent',
    });

    // Create transporter with validated config
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });

    // Verify transporter configuration
    try {
      await transporter.verify();
    } catch (error) {
      console.error('SMTP verification failed:', error);
      return NextResponse.json(
        { error: 'Email service unavailable' },
        { status: 503 }
      );
    }

    // Create email content with sanitized data
    const emailTemplate =
      'Dear ' +
      sanitizedName +
      ',\n\n' +
      'Thank you for submitting your application to become a Talimi tutor! We appreciate your interest in joining our community of expert educators.\n\n' +
      'We have received your application and our team is currently reviewing it. We will verify all the information you provided and assess your qualifications.\n\n' +
      'You can expect to hear from us within 3-5 business days with the next steps. If we need any additional information, we will contact you directly.\n\n' +
      'In the meantime, if you have any questions, feel free to reach out to us.\n\n' +
      'Best regards,\nThe Talimi Team';

    // Send email with retry logic
    let attempts = 0;
    let lastError: Error | null = null;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
      try {
        await transporter.sendMail({
          from: process.env.SMTP_FROM_EMAIL!,
          to: sanitizedEmail,
          subject: 'Application Received - Talimi Tutor Program',
          text: emailTemplate,
          html:
            '<pre style="font-family: Arial, sans-serif; white-space: pre-wrap;">' +
            emailTemplate +
            '</pre>',
        });

        // Success - log successful send
        console.log('[Email Success]', {
          userId: authContext.userId,
          recipientEmail: sanitizedEmail,
          timestamp: new Date().toISOString(),
        });

        return NextResponse.json(
          { message: 'Confirmation email sent successfully' },
          { status: 200 }
        );
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        attempts++;

        if (attempts < maxAttempts) {
          // Exponential backoff
          await new Promise((resolve) => setTimeout(resolve, Math.pow(2, attempts) * 1000));
        }
      }
    }

    // All retries failed
    console.error('[Email Failure]', {
      userId: authContext.userId,
      recipientEmail: sanitizedEmail,
      error: lastError?.message,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json(
      { error: 'Failed to send confirmation email. Please try again later.' },
      { status: 500 }
    );
  } catch (error) {
    console.error('Unexpected error in email API:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}

