'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { AlertCircle, CheckCircle2, Loader2, Upload, X } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, addDoc, query, where, getDocs } from 'firebase/firestore';

const CURRICULUMS = ['IB', 'GCSE', 'AP', 'CBSE', 'IGCSE', 'A-Level', 'SAT', 'ACT', 'Saudi National'];

const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Arabic', 'History', 'Geography', 'Computer Science', 'Economics', 'Accounting', 'French'];

interface ApplicationFormData {
  fullName: string;
  email: string;
  mobileNumber: string;
  whatsappNumber: string;
  education: string;
  yearsOfExperience: number;
  selectedCurriculums: string[];
  selectedSubjects: string[];
  additionalInfo: string;
}

export default function BecomeTutorPage() {
  const t = useTranslations('become-tutor') || {};
  const locale = useLocale();
  const router = useRouter();

  const [formData, setFormData] = useState<ApplicationFormData>({
    fullName: '',
    email: '',
    mobileNumber: '',
    whatsappNumber: '',
    education: '',
    yearsOfExperience: 0,
    selectedCurriculums: [],
    selectedSubjects: [],
    additionalInfo: '',
  });

  const [cvFile, setCvFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const toggleCurriculum = (curriculum: string) => {
    setFormData(prev => ({
      ...prev,
      selectedCurriculums: prev.selectedCurriculums.includes(curriculum)
        ? prev.selectedCurriculums.filter(c => c !== curriculum)
        : [...prev.selectedCurriculums, curriculum]
    }));
  };

  const toggleSubject = (subject: string) => {
    setFormData(prev => ({
      ...prev,
      selectedSubjects: prev.selectedSubjects.includes(subject)
        ? prev.selectedSubjects.filter(s => s !== subject)
        : [...prev.selectedSubjects, subject]
    }));
  };

  const handleCVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setCvFile(file);
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.fullName.trim()) errors.fullName = 'Name is required';
    if (!formData.email.trim()) errors.email = 'Email is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) errors.email = 'Invalid email';
    if (!formData.mobileNumber.trim()) errors.mobileNumber = 'Mobile number is required';
    if (!formData.education.trim()) errors.education = 'Education is required';
    if (formData.yearsOfExperience < 0) errors.yearsOfExperience = 'Experience must be positive';
    if (formData.selectedCurriculums.length === 0) errors.curriculums = 'Select at least one curriculum';
    if (formData.selectedSubjects.length === 0) errors.subjects = 'Select at least one subject';
    if (!cvFile) errors.cv = 'CV is required';

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      setError('Please fix the errors below');
      return;
    }

    try {
      setLoading(true);
      setError('');

      // Check if email exists in users collection (already has account)
      const usersRef = collection(db, 'users');
      const usersQuery = query(usersRef, where('email', '==', formData.email));
      const usersDocs = await getDocs(usersQuery);

      if (!usersDocs.empty) {
        setError('You already have an account. Please login to continue.');
        setLoading(false);
        setTimeout(() => router.push(`/${locale}/login`), 2000);
        return;
      }

      // Check if email exists in tutor_applications collection
      const applicationsRef = collection(db, 'tutor_applications');
      const applicationsQuery = query(applicationsRef, where('email', '==', formData.email));
      const applicationsDocs = await getDocs(applicationsQuery);

      if (!applicationsDocs.empty) {
        setError('You have already submitted an application. Check your email for updates.');
        setLoading(false);
        return;
      }

      // Convert CV to base64 for storage
      let cvBase64 = '';
      if (cvFile) {
        cvBase64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(cvFile);
        });
      }

      // Submit application to Firebase (email is new - safe to proceed)
      await addDoc(applicationsRef, {
        ...formData,
        selectedSubjects: formData.selectedSubjects,
        cv: cvBase64,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });

      // Send confirmation email
      await fetch('/api/send-application-confirmation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.fullName,
          email: formData.email,
        }),
      });

      setSuccess(true);
      setTimeout(() => {
        router.push(`/${locale}`);
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit application');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-md p-8 max-w-md w-full text-center">
          <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Application Submitted!</h2>
          <p className="text-gray-600 mb-4">
            Thank you for applying. We'll review your application and contact you soon.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Become a Talimi Tutor</h1>
          <p className="text-gray-600 mb-8">
            Join our community of expert educators. Fill out the form below to apply.
          </p>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-red-700">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Full Name */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => setFormData(prev => ({ ...prev, fullName: e.target.value }))}
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  validationErrors.fullName ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {validationErrors.fullName && <p className="text-red-500 text-sm mt-1">{validationErrors.fullName}</p>}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  validationErrors.email ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {validationErrors.email && <p className="text-red-500 text-sm mt-1">{validationErrors.email}</p>}
            </div>

            {/* Mobile Number */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Mobile Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                value={formData.mobileNumber}
                onChange={(e) => setFormData(prev => ({ ...prev, mobileNumber: e.target.value }))}
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  validationErrors.mobileNumber ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {validationErrors.mobileNumber && <p className="text-red-500 text-sm mt-1">{validationErrors.mobileNumber}</p>}
            </div>

            {/* WhatsApp Number */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                WhatsApp Number
              </label>
              <input
                type="tel"
                value={formData.whatsappNumber}
                onChange={(e) => setFormData(prev => ({ ...prev, whatsappNumber: e.target.value }))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Education */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Education <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.education}
                onChange={(e) => setFormData(prev => ({ ...prev, education: e.target.value }))}
                placeholder="e.g., Bachelor in Mathematics"
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  validationErrors.education ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {validationErrors.education && <p className="text-red-500 text-sm mt-1">{validationErrors.education}</p>}
            </div>

            {/* Years of Experience */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Years of Experience <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                value={formData.yearsOfExperience}
                onChange={(e) => setFormData(prev => ({ ...prev, yearsOfExperience: parseInt(e.target.value) || 0 }))}
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  validationErrors.yearsOfExperience ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {validationErrors.yearsOfExperience && <p className="text-red-500 text-sm mt-1">{validationErrors.yearsOfExperience}</p>}
            </div>

            {/* Curriculum Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-3">
                Curriculums You Teach <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {CURRICULUMS.map(curriculum => (
                  <label key={curriculum} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.selectedCurriculums.includes(curriculum)}
                      onChange={() => toggleCurriculum(curriculum)}
                      className="w-4 h-4 rounded border-gray-300 text-blue-600"
                    />
                    <span className="text-sm text-gray-700">{curriculum}</span>
                  </label>
                ))}
              </div>
              {validationErrors.curriculums && <p className="text-red-500 text-sm mt-2">{validationErrors.curriculums}</p>}
            </div>

            {/* Subjects Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-3">
                Subjects You Teach <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {SUBJECTS.map(subject => (
                  <label key={subject} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.selectedSubjects.includes(subject)}
                      onChange={() => toggleSubject(subject)}
                      className="w-4 h-4 rounded border-gray-300 text-blue-600"
                    />
                    <span className="text-sm text-gray-700">{subject}</span>
                  </label>
                ))}
              </div>
              {validationErrors.subjects && <p className="text-red-500 text-sm mt-2">{validationErrors.subjects}</p>}
            </div>

            {/* CV Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Upload CV (PDF) <span className="text-red-500">*</span>
              </label>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg p-6 cursor-pointer hover:border-blue-500 transition-colors">
                <Upload className="w-8 h-8 text-gray-400 mb-2" />
                <span className="text-sm text-gray-600">{cvFile ? cvFile.name : 'Click to upload PDF'}</span>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handleCVUpload}
                  className="hidden"
                />
              </label>
              {validationErrors.cv && <p className="text-red-500 text-sm mt-2">{validationErrors.cv}</p>}
            </div>

            {/* Additional Info */}
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Additional Information
              </label>
              <textarea
                value={formData.additionalInfo}
                onChange={(e) => setFormData(prev => ({ ...prev, additionalInfo: e.target.value }))}
                rows={4}
                placeholder="Tell us about your teaching experience and why you want to join Talimi..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Submitting...' : 'Submit Application'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}