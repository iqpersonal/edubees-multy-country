import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function TermsOfServicePage() {
    return (
        <main className="min-h-screen bg-slate-50">
            <nav className="w-full py-6 px-8 flex items-center gap-4 bg-white sticky top-0 z-50 border-b border-slate-100">
                <Link href="/" className="p-2 hover:bg-slate-100 rounded-full transition">
                    <ArrowLeft className="w-6 h-6 text-slate-600" />
                </Link>
                <h1 className="text-2xl font-bold text-primary">Terms of Service</h1>
            </nav>

            <div className="max-w-4xl mx-auto px-8 py-12">
                <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200">
                    <p className="text-sm text-slate-500 mb-8">
                        Last Updated: December 8, 2025
                    </p>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">1. Acceptance of Terms</h2>
                        <p className="text-slate-700 leading-relaxed">
                            By accessing or using EduBees (&quot;the Platform&quot;, &quot;our service&quot;), you agree to be bound by these Terms
                            of Service (&quot;Terms&quot;). If you do not agree to these Terms, please do not use our Platform.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">2. Description of Service</h2>
                        <p className="text-slate-700 leading-relaxed">
                            EduBees is an online education platform that connects students with qualified tutors for live video
                            courses, homework assistance, and course enrollment. We provide the platform and tools to facilitate
                            these connections but are not directly responsible for the quality of tutoring services provided.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">3. User Accounts</h2>
                        <h3 className="text-xl font-semibold text-slate-800 mb-3 mt-4">3.1 Registration</h3>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-4">
                            <li>You must be at least 13 years old to create an account</li>
                            <li>You must provide accurate and complete information</li>
                            <li>You are responsible for maintaining the security of your account</li>
                            <li>You must not share your account credentials with others</li>
                        </ul>

                        <h3 className="text-xl font-semibold text-slate-800 mb-3 mt-6">3.2 Account Types</h3>
                        <p className="text-slate-700 leading-relaxed mb-2"><strong>Students:</strong></p>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-8">
                            <li>Can book sessions with tutors</li>
                            <li>Can enroll in courses</li>
                            <li>Can leave reviews and ratings</li>
                        </ul>
                        <p className="text-slate-700 leading-relaxed mb-2 mt-4"><strong>Tutors:</strong></p>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-8">
                            <li>Must be verified before offering services</li>
                            <li>Are responsible for the quality of their teaching</li>
                            <li>Must comply with our tutor guidelines</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">4. Bookings and Payments</h2>
                        <h3 className="text-xl font-semibold text-slate-800 mb-3 mt-4">4.1 Booking Sessions</h3>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-4">
                            <li>All bookings are subject to tutor availability</li>
                            <li>You must attend scheduled sessions or cancel in advance</li>
                            <li>Late cancellations (less than 24 hours) may not be refunded</li>
                        </ul>

                        <h3 className="text-xl font-semibold text-slate-800 mb-3 mt-6">4.2 Payments</h3>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-4">
                            <li>Payment is required at the time of booking</li>
                            <li>We use secure third-party payment processors</li>
                            <li>All prices are in Indian Rupees (INR) unless otherwise stated</li>
                            <li>Platform fees may apply to all transactions</li>
                        </ul>

                        <h3 className="text-xl font-semibold text-slate-800 mb-3 mt-6">4.3 Refund Policy</h3>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-4">
                            <li>Cancellations more than 24 hours before the session: Full refund</li>
                            <li>Cancellations less than 24 hours: No refund</li>
                            <li>Technical issues on our end: Full refund</li>
                            <li>Tutor no-shows: Full refund</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">5. User Conduct</h2>
                        <p className="text-slate-700 leading-relaxed mb-3">
                            You agree NOT to:
                        </p>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-4">
                            <li>Use the Platform for any illegal purpose</li>
                            <li>Harass, abuse, or harm other users</li>
                            <li>Impersonate others or provide false information</li>
                            <li>Interfere with or disrupt the Platform</li>
                            <li>Attempt to gain unauthorized access to any part of the Platform</li>
                            <li>Use automated systems to scrape content</li>
                            <li>Share inappropriate or offensive content</li>
                            <li>Circumvent the Platform to arrange direct payments</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">6. Intellectual Property</h2>
                        <h3 className="text-xl font-semibold text-slate-800 mb-3 mt-4">6.1 Our Content</h3>
                        <p className="text-slate-700 leading-relaxed">
                            All content on the Platform, including text, graphics, logos, and software, is owned by EduBees or
                            its licensors and is protected by intellectual property laws.
                        </p>

                        <h3 className="text-xl font-semibold text-slate-800 mb-3 mt-6">6.2 User Content</h3>
                        <p className="text-slate-700 leading-relaxed">
                            You retain ownership of content you create but grant us a license to use, display, and distribute
                            it as necessary to provide our services.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">7. Tutor Responsibilities</h2>
                        <p className="text-slate-700 leading-relaxed mb-3">
                            Tutors agree to:
                        </p>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-4">
                            <li>Provide accurate information about qualifications and experience</li>
                            <li>Deliver high-quality educational services</li>
                            <li>Maintain professionalism at all times</li>
                            <li>Be punctual for scheduled sessions</li>
                            <li>Respect student privacy and confidentiality</li>
                            <li>Comply with all applicable laws and regulations</li>
                            <li>Not engage in any form of discrimination or harassment</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">8. Disclaimers</h2>
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                            <p className="text-slate-700 leading-relaxed">
                                <strong>The Platform is provided &quot;AS IS&quot; without warranties of any kind.</strong> We do not guarantee:
                            </p>
                        </div>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-4">
                            <li>The quality of tutoring services provided by individual tutors</li>
                            <li>Specific educational outcomes or grade improvements</li>
                            <li>Uninterrupted or error-free operation of the Platform</li>
                            <li>That the Platform will meet your specific requirements</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">9. Limitation of Liability</h2>
                        <p className="text-slate-700 leading-relaxed">
                            To the maximum extent permitted by law, EduBees shall not be liable for any indirect, incidental,
                            special, consequential, or punitive damages, or any loss of profits or revenues, whether incurred
                            directly or indirectly. Our total liability shall not exceed the amount you paid us in the past
                            12 months.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">10. Indemnification</h2>
                        <p className="text-slate-700 leading-relaxed">
                            You agree to indemnify and hold harmless EduBees, its affiliates, and their respective officers,
                            directors, employees, and agents from any claims, damages, losses, liabilities, and expenses
                            arising out of your use of the Platform or violation of these Terms.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">11. Termination</h2>
                        <p className="text-slate-700 leading-relaxed mb-3">
                            We may terminate or suspend your account immediately, without prior notice, for:
                        </p>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-4">
                            <li>Violation of these Terms</li>
                            <li>Fraudulent or illegal activities</li>
                            <li>Repeated complaints from other users</li>
                            <li>Extended periods of inactivity</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">12. Dispute Resolution</h2>
                        <h3 className="text-xl font-semibold text-slate-800 mb-3 mt-4">12.1 Governing Law</h3>
                        <p className="text-slate-700 leading-relaxed">
                            These Terms shall be governed by the laws of India.
                        </p>

                        <h3 className="text-xl font-semibold text-slate-800 mb-3 mt-6">12.2 Arbitration</h3>
                        <p className="text-slate-700 leading-relaxed">
                            Any disputes arising from these Terms or your use of the Platform shall be resolved through binding
                            arbitration, except where prohibited by law.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">13. Changes to Terms</h2>
                        <p className="text-slate-700 leading-relaxed">
                            We reserve the right to modify these Terms at any time. We will notify users of material changes
                            via email or through the Platform. Your continued use of the Platform after changes constitute
                            acceptance of the new Terms.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">14. Miscellaneous</h2>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-4">
                            <li><strong>Severability:</strong> If any provision is found unenforceable, the remaining provisions continue in effect</li>
                            <li><strong>Waiver:</strong> Failure to enforce any right does not constitute a waiver</li>
                            <li><strong>Assignment:</strong> You may not assign these Terms without our consent</li>
                            <li><strong>Entire Agreement:</strong> These Terms constitute the entire agreement between you and EduBees</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">15. Contact Information</h2>
                        <p className="text-slate-700 leading-relaxed mb-3">
                            For questions about these Terms, please contact us:
                        </p>
                        <div className="bg-slate-50 rounded-lg p-4">
                            <p className="text-slate-700"><strong>Email:</strong> legal@edubees.com</p>
                            <p className="text-slate-700 mt-2"><strong>Support:</strong> support@edubees.com</p>
                            <p className="text-slate-700 mt-2"><strong>Address:</strong> [Your Company Address]</p>
                        </div>
                    </section>

                    <div className="mt-12 pt-8 border-t border-slate-200">
                        <p className="text-sm text-slate-600 text-center">
                            By using EduBees, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
                        </p>
                    </div>
                </div>
            </div>
        </main>
    );
}
