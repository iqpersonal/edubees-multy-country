/**
 * Email Templates for Talimi Payment System
 * Templates for various payment-related notifications
 */

export interface EmailTemplate {
    subject: string;
    html: string;
    text: string;
}

/**
 * Payment Confirmation Email (Student)
 */
export function paymentConfirmationEmail(
    studentName: string,
    tutorName: string,
    amount: number,
    currency: string,
    classDate: string,
    transactionId: string
): EmailTemplate {
    const subject = `Payment Confirmation - ${tutorName}`;
    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
                .content { margin-bottom: 20px; }
                .section { margin: 20px 0; }
                .detail { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
                .label { font-weight: bold; color: #666; }
                .amount { font-size: 24px; font-weight: bold; color: #28a745; }
                .footer { background-color: #f8f9fa; padding: 15px; border-radius: 5px; text-align: center; font-size: 12px; color: #666; }
                .btn { display: inline-block; padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; margin-top: 15px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>Payment Successful!</h1>
                    <p>Thank you for your payment, ${studentName}!</p>
                </div>
                
                <div class="content">
                    <div class="section">
                        <h2>Booking Details</h2>
                        <div class="detail">
                            <span class="label">Tutor:</span>
                            <span>${tutorName}</span>
                        </div>
                        <div class="detail">
                            <span class="label">Class Date:</span>
                            <span>${new Date(classDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                    </div>
                    
                    <div class="section">
                        <h2>Payment Details</h2>
                        <div class="detail">
                            <span class="label">Amount Paid:</span>
                            <span class="amount">${amount} ${currency}</span>
                        </div>
                        <div class="detail">
                            <span class="label">Transaction ID:</span>
                            <span>${transactionId}</span>
                        </div>
                        <div class="detail">
                            <span class="label">Date:</span>
                            <span>${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                        </div>
                    </div>
                    
                    <div class="section">
                        <p>Your booking is confirmed! You will receive a reminder before your class.</p>
                        <a href="https://talimi.com/bookings" class="btn">View Your Bookings</a>
                    </div>
                </div>
                
                <div class="footer">
                    <p>© 2025 Talimi. All rights reserved.</p>
                    <p>This is an automated message, please do not reply to this email.</p>
                </div>
            </div>
        </body>
        </html>
    `;
    
    const text = `
Payment Successful!

Thank you for your payment, ${studentName}!

Booking Details:
- Tutor: ${tutorName}
- Class Date: ${new Date(classDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}

Payment Details:
- Amount Paid: ${amount} ${currency}
- Transaction ID: ${transactionId}
- Date: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}

Your booking is confirmed! You will receive a reminder before your class.

© 2025 Talimi. All rights reserved.
    `;
    
    return { subject, html, text };
}

/**
 * Payout Request Confirmation Email (Tutor)
 */
export function payoutRequestConfirmationEmail(
    tutorName: string,
    amount: number,
    currency: string,
    payoutId: string
): EmailTemplate {
    const subject = `Payout Request Submitted - ${amount} ${currency}`;
    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
                .content { margin-bottom: 20px; }
                .section { margin: 20px 0; }
                .detail { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
                .label { font-weight: bold; color: #666; }
                .amount { font-size: 24px; font-weight: bold; color: #28a745; }
                .status { display: inline-block; padding: 8px 12px; background-color: #ffc107; color: white; border-radius: 5px; font-weight: bold; }
                .footer { background-color: #f8f9fa; padding: 15px; border-radius: 5px; text-align: center; font-size: 12px; color: #666; }
                .btn { display: inline-block; padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; margin-top: 15px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>Payout Request Submitted</h1>
                    <p>Hi ${tutorName},</p>
                </div>
                
                <div class="content">
                    <div class="section">
                        <p>Your payout request has been received and is under review by our admin team.</p>
                    </div>
                    
                    <div class="section">
                        <h2>Request Details</h2>
                        <div class="detail">
                            <span class="label">Amount:</span>
                            <span class="amount">${amount} ${currency}</span>
                        </div>
                        <div class="detail">
                            <span class="label">Request ID:</span>
                            <span>${payoutId}</span>
                        </div>
                        <div class="detail">
                            <span class="label">Status:</span>
                            <span class="status">⏳ Pending</span>
                        </div>
                        <div class="detail">
                            <span class="label">Submitted Date:</span>
                            <span>${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                        </div>
                    </div>
                    
                    <div class="section">
                        <h3>What Happens Next?</h3>
                        <ol>
                            <li><strong>Admin Review:</strong> Our team will verify your bank details and payout eligibility (typically within 24 hours)</li>
                            <li><strong>Approval/Rejection:</strong> You'll receive an email confirmation of approval or reason for rejection</li>
                            <li><strong>Bank Transfer:</strong> Once approved, we'll initiate the bank transfer to your account</li>
                            <li><strong>Completion:</strong> You'll receive a tracking number via email once the transfer is processed</li>
                        </ol>
                    </div>
                    
                    <div class="section">
                        <p><strong>Important:</strong> Make sure your bank details are correct. Any errors may delay your payout.</p>
                        <a href="https://talimi.com/earnings" class="btn">Check Payout Status</a>
                    </div>
                </div>
                
                <div class="footer">
                    <p>© 2025 Talimi. All rights reserved.</p>
                    <p>This is an automated message, please do not reply to this email.</p>
                </div>
            </div>
        </body>
        </html>
    `;
    
    const text = `
Payout Request Submitted

Hi ${tutorName},

Your payout request has been received and is under review by our admin team.

Request Details:
- Amount: ${amount} ${currency}
- Request ID: ${payoutId}
- Status: ⏳ Pending
- Submitted Date: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}

What Happens Next?
1. Admin Review: Our team will verify your bank details and payout eligibility (typically within 24 hours)
2. Approval/Rejection: You'll receive an email confirmation of approval or reason for rejection
3. Bank Transfer: Once approved, we'll initiate the bank transfer to your account
4. Completion: You'll receive a tracking number via email once the transfer is processed

Important: Make sure your bank details are correct. Any errors may delay your payout.

© 2025 Talimi. All rights reserved.
    `;
    
    return { subject, html, text };
}

/**
 * Payout Approved Email (Tutor)
 */
export function payoutApprovedEmail(
    tutorName: string,
    amount: number,
    currency: string,
    payoutId: string,
    estimatedArrival: string
): EmailTemplate {
    const subject = `Payout Approved! - ${amount} ${currency}`;
    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background-color: #d4edda; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
                .content { margin-bottom: 20px; }
                .section { margin: 20px 0; }
                .detail { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
                .label { font-weight: bold; color: #666; }
                .amount { font-size: 24px; font-weight: bold; color: #28a745; }
                .status { display: inline-block; padding: 8px 12px; background-color: #28a745; color: white; border-radius: 5px; font-weight: bold; }
                .footer { background-color: #f8f9fa; padding: 15px; border-radius: 5px; text-align: center; font-size: 12px; color: #666; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>✅ Payout Approved!</h1>
                    <p>Great news, ${tutorName}!</p>
                </div>
                
                <div class="content">
                    <div class="section">
                        <p>Your payout request has been approved and we're processing the bank transfer to your account.</p>
                    </div>
                    
                    <div class="section">
                        <h2>Payout Details</h2>
                        <div class="detail">
                            <span class="label">Amount:</span>
                            <span class="amount">${amount} ${currency}</span>
                        </div>
                        <div class="detail">
                            <span class="label">Payout ID:</span>
                            <span>${payoutId}</span>
                        </div>
                        <div class="detail">
                            <span class="label">Status:</span>
                            <span class="status">🔄 Processing</span>
                        </div>
                        <div class="detail">
                            <span class="label">Estimated Arrival:</span>
                            <span>${new Date(estimatedArrival).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                        </div>
                    </div>
                    
                    <div class="section">
                        <h3>Timeline</h3>
                        <ul>
                            <li><strong>Now:</strong> Bank transfer initiated</li>
                            <li><strong>24-48 hours:</strong> Transfer processing by bank</li>
                            <li><strong>By ${new Date(estimatedArrival).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}:</strong> Funds should appear in your account</li>
                        </ul>
                    </div>
                    
                    <div class="section">
                        <p><strong>Tip:</strong> Bank transfer times may vary depending on your bank. International transfers may take longer.</p>
                    </div>
                </div>
                
                <div class="footer">
                    <p>© 2025 Talimi. All rights reserved.</p>
                    <p>This is an automated message, please do not reply to this email.</p>
                </div>
            </div>
        </body>
        </html>
    `;
    
    const text = `
✅ Payout Approved!

Great news, ${tutorName}!

Your payout request has been approved and we're processing the bank transfer to your account.

Payout Details:
- Amount: ${amount} ${currency}
- Payout ID: ${payoutId}
- Status: 🔄 Processing
- Estimated Arrival: ${new Date(estimatedArrival).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}

Timeline:
- Now: Bank transfer initiated
- 24-48 hours: Transfer processing by bank
- By ${new Date(estimatedArrival).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}: Funds should appear in your account

Tip: Bank transfer times may vary depending on your bank. International transfers may take longer.

© 2025 Talimi. All rights reserved.
    `;
    
    return { subject, html, text };
}

/**
 * Payout Rejected Email (Tutor)
 */
export function payoutRejectedEmail(
    tutorName: string,
    amount: number,
    currency: string,
    payoutId: string,
    reason: string
): EmailTemplate {
    const subject = `Payout Request Declined - ${amount} ${currency}`;
    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background-color: #f8d7da; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
                .content { margin-bottom: 20px; }
                .section { margin: 20px 0; }
                .detail { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
                .label { font-weight: bold; color: #666; }
                .amount { font-size: 24px; font-weight: bold; color: #dc3545; }
                .reason { background-color: #fff3cd; padding: 15px; border-radius: 5px; border-left: 4px solid #ffc107; }
                .footer { background-color: #f8f9fa; padding: 15px; border-radius: 5px; text-align: center; font-size: 12px; color: #666; }
                .btn { display: inline-block; padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px; margin-top: 15px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>❌ Payout Request Declined</h1>
                    <p>Hi ${tutorName},</p>
                </div>
                
                <div class="content">
                    <div class="section">
                        <p>Unfortunately, your payout request could not be processed.</p>
                    </div>
                    
                    <div class="section">
                        <h2>Request Details</h2>
                        <div class="detail">
                            <span class="label">Amount:</span>
                            <span class="amount">${amount} ${currency}</span>
                        </div>
                        <div class="detail">
                            <span class="label">Payout ID:</span>
                            <span>${payoutId}</span>
                        </div>
                    </div>
                    
                    <div class="section">
                        <h3>Reason for Rejection</h3>
                        <div class="reason">
                            <p>${reason}</p>
                        </div>
                    </div>
                    
                    <div class="section">
                        <h3>What You Can Do</h3>
                        <ol>
                            <li>Review your bank details to ensure they are correct</li>
                            <li>Check that your IBAN is in the correct format for your country</li>
                            <li>Verify your account holder name matches your bank records</li>
                            <li>Contact support if you need help: support@talimi.com</li>
                        </ol>
                        <a href="https://talimi.com/earnings/bank-details" class="btn">Update Bank Details</a>
                    </div>
                    
                    <div class="section">
                        <p><strong>Your funds are still in your Talimi wallet.</strong> You can try submitting another payout request once you've resolved the issue.</p>
                    </div>
                </div>
                
                <div class="footer">
                    <p>© 2025 Talimi. All rights reserved.</p>
                    <p>This is an automated message, please do not reply to this email.</p>
                </div>
            </div>
        </body>
        </html>
    `;
    
    const text = `
❌ Payout Request Declined

Hi ${tutorName},

Unfortunately, your payout request could not be processed.

Request Details:
- Amount: ${amount} ${currency}
- Payout ID: ${payoutId}

Reason for Rejection:
${reason}

What You Can Do:
1. Review your bank details to ensure they are correct
2. Check that your IBAN is in the correct format for your country
3. Verify your account holder name matches your bank records
4. Contact support if you need help: support@talimi.com

Your funds are still in your Talimi wallet. You can try submitting another payout request once you've resolved the issue.

© 2025 Talimi. All rights reserved.
    `;
    
    return { subject, html, text };
}

/**
 * Payout Completed Email (Tutor)
 */
export function payoutCompletedEmail(
    tutorName: string,
    amount: number,
    currency: string,
    payoutId: string,
    trackingNumber: string
): EmailTemplate {
    const subject = `Payout Completed! - ${amount} ${currency}`;
    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background-color: #d4edda; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
                .content { margin-bottom: 20px; }
                .section { margin: 20px 0; }
                .detail { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
                .label { font-weight: bold; color: #666; }
                .amount { font-size: 24px; font-weight: bold; color: #28a745; }
                .status { display: inline-block; padding: 8px 12px; background-color: #28a745; color: white; border-radius: 5px; font-weight: bold; }
                .tracking { background-color: #f8f9fa; padding: 15px; border-radius: 5px; font-family: monospace; }
                .footer { background-color: #f8f9fa; padding: 15px; border-radius: 5px; text-align: center; font-size: 12px; color: #666; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>✅ Payout Complete!</h1>
                    <p>Your earnings have been transferred to your bank account, ${tutorName}!</p>
                </div>
                
                <div class="content">
                    <div class="section">
                        <p>The funds from your payout request have been successfully sent to your registered bank account.</p>
                    </div>
                    
                    <div class="section">
                        <h2>Payout Details</h2>
                        <div class="detail">
                            <span class="label">Amount:</span>
                            <span class="amount">${amount} ${currency}</span>
                        </div>
                        <div class="detail">
                            <span class="label">Payout ID:</span>
                            <span>${payoutId}</span>
                        </div>
                        <div class="detail">
                            <span class="label">Status:</span>
                            <span class="status">✅ Completed</span>
                        </div>
                        <div class="detail">
                            <span class="label">Date:</span>
                            <span>${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                        </div>
                    </div>
                    
                    <div class="section">
                        <h3>Bank Transfer Tracking</h3>
                        <div class="tracking">
                            <strong>Tracking Number:</strong> ${trackingNumber}
                        </div>
                        <p>You can use this tracking number to check the status of your transfer with your bank if needed.</p>
                    </div>
                    
                    <div class="section">
                        <h3>Timeline</h3>
                        <ul>
                            <li>✅ Request Submitted</li>
                            <li>✅ Admin Approved</li>
                            <li>✅ Bank Transfer Initiated</li>
                            <li>✅ Transfer Completed</li>
                        </ul>
                    </div>
                </div>
                
                <div class="footer">
                    <p>© 2025 Talimi. All rights reserved.</p>
                    <p>This is an automated message, please do not reply to this email.</p>
                </div>
            </div>
        </body>
        </html>
    `;
    
    const text = `
✅ Payout Complete!

Your earnings have been transferred to your bank account, ${tutorName}!

Payout Details:
- Amount: ${amount} ${currency}
- Payout ID: ${payoutId}
- Status: ✅ Completed
- Date: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}

Bank Transfer Tracking:
Tracking Number: ${trackingNumber}

You can use this tracking number to check the status of your transfer with your bank if needed.

© 2025 Talimi. All rights reserved.
    `;
    
    return { subject, html, text };
}
