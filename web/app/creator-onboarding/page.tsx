'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2, ArrowRight, ArrowLeft } from 'lucide-react';
import { db, auth } from '@/lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { useEffect } from 'react';

const CATEGORIES = [
  'Education', 'Technology', 'Business', 'Health & Fitness',
  'Arts & Design', 'Music', 'Photography', 'Marketing',
  'Personal Development', 'Finance', 'Cooking', 'Languages',
];

interface OnboardingData {
  brandName: string;
  tagline: string;
  bio: string;
  categories: string[];
  socialLinks: {
    website: string;
    youtube: string;
    instagram: string;
    twitter: string;
    linkedin: string;
  };
}

export default function CreatorOnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState<OnboardingData>({
    brandName: '',
    tagline: '',
    bio: '',
    categories: [],
    socialLinks: {
      website: '',
      youtube: '',
      instagram: '',
      twitter: '',
      linkedin: '',
    },
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.push('/login');
        return;
      }
      setUserId(user.uid);
    });
    return () => unsubscribe();
  }, [router]);

  const toggleCategory = (category: string) => {
    setFormData(prev => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter(c => c !== category)
        : [...prev.categories, category],
    }));
  };

  const handleSubmit = async () => {
    if (!userId) return;

    if (!formData.brandName.trim()) {
      setError('Brand name is required');
      return;
    }
    if (formData.categories.length === 0) {
      setError('Select at least one category');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        brandName: formData.brandName.trim(),
        tagline: formData.tagline.trim(),
        bio: formData.bio.trim(),
        categories: formData.categories,
        socialLinks: Object.fromEntries(
          Object.entries(formData.socialLinks).filter(([, v]) => v.trim() !== '')
        ),
        creatorSince: new Date().toISOString(),
        isCreatorVerified: false,
        subscriptionTier: 'free',
        updatedAt: new Date().toISOString(),
      });

      setSuccess(true);
      setTimeout(() => router.push('/creator-dashboard'), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-md p-8 max-w-md w-full text-center">
          <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome, Creator!</h2>
          <p className="text-gray-600 mb-4">
            Your creator profile is set up. Redirecting to your dashboard...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8">
          {/* Progress indicator */}
          <div className="flex items-center justify-center mb-8 gap-2">
            {[1, 2, 3].map(s => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  s <= step ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
                }`}>{s}</div>
                {s < 3 && <div className={`w-12 h-1 ${s < step ? 'bg-blue-600' : 'bg-gray-200'}`} />}
              </div>
            ))}
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {step === 1 && 'Set Up Your Brand'}
            {step === 2 && 'Choose Your Categories'}
            {step === 3 && 'Connect Your Socials'}
          </h1>
          <p className="text-gray-600 mb-8">
            {step === 1 && 'Tell your audience who you are and what you offer.'}
            {step === 2 && 'Help members discover your content.'}
            {step === 3 && 'Link your social profiles to grow your audience.'}
          </p>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-red-700">{error}</p>
            </div>
          )}

          {/* Step 1: Brand Info */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Brand Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.brandName}
                  onChange={(e) => setFormData(prev => ({ ...prev, brandName: e.target.value }))}
                  placeholder="e.g., CodeWithAli, FitLife Academy"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  maxLength={80}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Tagline</label>
                <input
                  type="text"
                  value={formData.tagline}
                  onChange={(e) => setFormData(prev => ({ ...prev, tagline: e.target.value }))}
                  placeholder="e.g., Learn to code from scratch"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  maxLength={120}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">Bio</label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                  rows={4}
                  placeholder="Tell your audience about yourself, your expertise, and what they can expect..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  maxLength={1000}
                />
              </div>
            </div>
          )}

          {/* Step 2: Categories */}
          {step === 2 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  className={`p-3 rounded-lg border text-sm font-medium transition-colors ${
                    formData.categories.includes(cat)
                      ? 'bg-blue-50 border-blue-500 text-blue-700'
                      : 'border-gray-300 text-gray-700 hover:border-blue-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {/* Step 3: Social Links */}
          {step === 3 && (
            <div className="space-y-4">
              {(['website', 'youtube', 'instagram', 'twitter', 'linkedin'] as const).map(platform => (
                <div key={platform}>
                  <label className="block text-sm font-medium text-gray-900 mb-1 capitalize">
                    {platform}
                  </label>
                  <input
                    type="url"
                    value={formData.socialLinks[platform]}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      socialLinks: { ...prev.socialLinks, [platform]: e.target.value },
                    }))}
                    placeholder={`https://${platform}.com/yourprofile`}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Navigation buttons */}
          <div className="flex justify-between mt-8">
            {step > 1 ? (
              <button
                onClick={() => { setStep(step - 1); setError(''); }}
                className="flex items-center gap-2 px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            ) : <div />}

            {step < 3 ? (
              <button
                onClick={() => {
                  if (step === 1 && !formData.brandName.trim()) {
                    setError('Brand name is required');
                    return;
                  }
                  setError('');
                  setStep(step + 1);
                }}
                className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Next <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading ? 'Setting up...' : 'Launch My Creator Profile'}
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}