import nodemailer from 'nodemailer';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { name, email } = await request.json();

    if (!name || !email) {
      return NextResponse.json(
        { error: 'Name and email are required' },
        { status: 400 }
      );
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });

    const emailTemplate = `Dear ${name},

Thank you for submitting your application to become a Talimi tutor! We appreciate your interest in joining our community of expert educators.

We have received your application and our team is currently reviewing it. We will verify all the information you provided and assess your qualifications.

You can expect to hear from us within 3-5 business days with the next steps. If we need any additional information, we will contact you directly.

In the meantime, if you have any questions, feel free to reach out to us.

Best regards,
The Talimi Team`;

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Application Received - Talimi Tutor Program',
      text: emailTemplate,
      html: `<pre style="font-family: Arial, sans-serif; white-space: pre-wrap;">${emailTemplate}</pre>`,
    });

    return NextResponse.json(
      { message: 'Confirmation email sent successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Email sending error:', error);
    return NextResponse.json(
      { error: 'Failed to send confirmation email' },
      { status: 500 }
    );
  }
}
