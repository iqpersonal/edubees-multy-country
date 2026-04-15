import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function PrivacyPolicyPage() {
    return (
        <main className="min-h-screen bg-slate-50">
            <nav className="w-full py-6 px-8 flex items-center gap-4 bg-white sticky top-0 z-50 border-b border-slate-100">
                <Link href="/" className="p-2 hover:bg-slate-100 rounded-full transition">
                    <ArrowLeft className="w-6 h-6 text-slate-600" />
                </Link>
                <h1 className="text-2xl font-bold text-primary">Privacy Policy</h1>
            </nav>

            <div className="max-w-4xl mx-auto px-8 py-12">
                <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200">
                    <p className="text-sm text-slate-500 mb-8">
                        Last Updated: December 8, 2025
                    </p>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">1. Introduction</h2>
                        <p className="text-slate-700 leading-relaxed">
                            Welcome to EduBees (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;). We are committed to protecting your personal information
                            and your right to privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard
                            your information when you use our platform.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">2. Information We Collect</h2>
                        <h3 className="text-xl font-semibold text-slate-800 mb-3 mt-4">2.1 Personal Information</h3>
                        <p className="text-slate-700 leading-relaxed mb-3">
                            We collect personal information that you voluntarily provide to us when you:
                        </p>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-4">
                            <li>Register for an account</li>
                            <li>Make a booking or payment</li>
                            <li>Contact our support team</li>
                            <li>Participate in surveys or promotions</li>
                        </ul>
                        <p className="text-slate-700 leading-relaxed mt-3">
                            This may include: name, email address, phone number, payment information, and educational background.
                        </p>

                        <h3 className="text-xl font-semibold text-slate-800 mb-3 mt-6">2.2 Automatically Collected Information</h3>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-4">
                            <li>Device information (IP address, browser type, operating system)</li>
                            <li>Usage data (pages visited, time spent, features used)</li>
                            <li>Location data (with your permission)</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">3. How We Use Your Information</h2>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-4">
                            <li>Provide, operate, and maintain our services</li>
                            <li>Process your transactions and send related information</li>
                            <li>Send you technical notices, updates, and security alerts</li>
                            <li>Respond to your comments, questions, and customer service requests</li>
                            <li>Improve our platform and develop new features</li>
                            <li>Monitor and analyze usage trends and preferences</li>
                            <li>Send you marketing communications (with your consent)</li>
                            <li>Detect, prevent, and address technical issues</li>
                        </ul>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">4. Information Sharing</h2>
                        <p className="text-slate-700 leading-relaxed mb-3">
                            We may share your information in the following situations:
                        </p>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-4">
                            <li><strong>With Tutors:</strong> When you book a session, tutors receive necessary information to provide services</li>
                            <li><strong>Service Providers:</strong> We use third-party services for payment processing, analytics, and hosting</li>
                            <li><strong>Legal Requirements:</strong> When required by law or to protect our rights</li>
                            <li><strong>Business Transfers:</strong> In connection with a merger, acquisition, or asset sale</li>
                        </ul>
                        <p className="text-slate-700 leading-relaxed mt-3">
                            We do not sell your personal information to third parties.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">5. Data Security</h2>
                        <p className="text-slate-700 leading-relaxed">
                            We implement appropriate technical and organizational security measures to protect your personal
                            information. However, no method of transmission over the Internet is 100% secure. We use Firebase
                            Authentication and Firestore security rules to protect your data, and all payment information is
                            processed through secure payment gateways.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">6. Your Rights</h2>
                        <p className="text-slate-700 leading-relaxed mb-3">
                            Depending on your location, you may have the following rights:
                        </p>
                        <ul className="list-disc list-inside text-slate-700 space-y-2 ml-4">
                            <li><strong>Access:</strong> Request access to your personal information</li>
                            <li><strong>Correction:</strong> Request correction of inaccurate data</li>
                            <li><strong>Deletion:</strong> Request deletion of your personal information</li>
                            <li><strong>Portability:</strong> Request transfer of your data</li>
                            <li><strong>Opt-out:</strong> Unsubscribe from marketing communications</li>
                        </ul>
                        <p className="text-slate-700 leading-relaxed mt-3">
                            To exercise these rights, please contact us at privacy@edubees.com.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">7. Cookies and Tracking</h2>
                        <p className="text-slate-700 leading-relaxed">
                            We use cookies and similar tracking technologies to track activity on our platform and store certain
                            information. You can instruct your browser to refuse all cookies or to indicate when a cookie is
                            being sent. However, some features may not function properly without cookies.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">8. Children&apos;s Privacy</h2>
                        <p className="text-slate-700 leading-relaxed">
                            Our service is intended for users aged 13 and older. We do not knowingly collect personal information
                            from children under 13. If you believe we have collected information from a child under 13, please
                            contact us immediately.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">9. International Data Transfers</h2>
                        <p className="text-slate-700 leading-relaxed">
                            Your information may be transferred to and processed in countries other than your own. We ensure
                            appropriate safeguards are in place to protect your information in accordance with this Privacy Policy.
                        </p>
                    </section>

                    <section className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">10. Changes to This Policy</h2>
                        <p className="text-slate-700 leading-relaxed">
                            We may update this Privacy Policy from time to time. We will notify you of any changes by posting
                            the new Privacy Policy on this page and updating the &quot;Last Updated&quot; date. You are advised to review
                            this Privacy Policy periodically for any changes.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">11. Contact Us</h2>
                        <p className="text-slate-700 leading-relaxed mb-3">
                            If you have any questions about this Privacy Policy, please contact us:
                        </p>
                        <div className="bg-slate-50 rounded-lg p-4">
                            <p className="text-slate-700"><strong>Email:</strong> privacy@edubees.com</p>
                            <p className="text-slate-700 mt-2"><strong>Address:</strong> [Your Company Address]</p>
                        </div>
                    </section>
                </div>
            </div>
        </main>
    );
}
