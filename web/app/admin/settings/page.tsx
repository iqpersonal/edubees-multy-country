'use client';

import { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Settings, Save, Globe, IndianRupee, Bell, Shield, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

interface PlatformSettings {
  platformName: string;
  supportEmail: string;
  contactPhone: string;
  currency: string;
  minPayoutAmount: number;
  commissionPercent: number;
  enableLiveClasses: boolean;
  enableRecordedClasses: boolean;
  enableAIHelper: boolean;
  enableQuiz: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  maxClassSize: number;
  defaultClassDuration: number;
  allowTeacherRegistration: boolean;
  requireTeacherVerification: boolean;
}

const defaults: PlatformSettings = {
  platformName: 'EduBees',
  supportEmail: '',
  contactPhone: '',
  currency: 'INR',
  minPayoutAmount: 500,
  commissionPercent: 15,
  enableLiveClasses: true,
  enableRecordedClasses: true,
  enableAIHelper: true,
  enableQuiz: true,
  maintenanceMode: false,
  maintenanceMessage: 'We are currently performing maintenance. Please check back shortly.',
  maxClassSize: 50,
  defaultClassDuration: 60,
  allowTeacherRegistration: true,
  requireTeacherVerification: true,
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<PlatformSettings>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'settings', 'platform'));
        if (snap.exists()) {
          setSettings({ ...defaults, ...snap.data() } as PlatformSettings);
        }
      } catch (err) {
        console.error('Error loading settings:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await setDoc(doc(db, 'settings', 'platform'), {
        ...settings,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const update = <K extends keyof PlatformSettings>(key: K, value: PlatformSettings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-secondary" />
    </div>
  );

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Platform Settings</h1>
          <p className="text-slate-500 text-sm mt-1">Configure platform-wide settings (super-admin only)</p>
        </div>
        <button onClick={handleSave} disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 bg-secondary text-white rounded-lg hover:bg-accent-dark transition font-medium text-sm disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {saved && (
        <div className="flex items-center gap-2 p-3 bg-accent-light/20 text-primary-dark rounded-lg text-sm">
          <CheckCircle className="w-4 h-4" /> Settings saved successfully.
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      {/* General */}
      <section className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-5">
          <Globe className="w-5 h-5 text-slate-500" />
          <h2 className="text-lg font-bold text-slate-900">General</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Platform Name</label>
            <input type="text" value={settings.platformName} onChange={e => update('platformName', e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-secondary" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Support Email</label>
            <input type="email" value={settings.supportEmail} onChange={e => update('supportEmail', e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-secondary" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contact Phone</label>
            <input type="tel" value={settings.contactPhone} onChange={e => update('contactPhone', e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-secondary" />
          </div>
        </div>
      </section>

      {/* Financial */}
      <section className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-5">
          <IndianRupee className="w-5 h-5 text-slate-500" />
          <h2 className="text-lg font-bold text-slate-900">Financial</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Currency</label>
            <select value={settings.currency} onChange={e => update('currency', e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
              <option value="INR">INR (\u20b9)</option>
              <option value="USD">USD ($)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Min Payout Amount (\u20b9)</label>
            <input type="number" min={0} value={settings.minPayoutAmount} onChange={e => update('minPayoutAmount', +e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Commission (%)</label>
            <input type="number" min={0} max={100} value={settings.commissionPercent} onChange={e => update('commissionPercent', +e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>
        </div>
      </section>

      {/* Class Defaults */}
      <section className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-5">
          <Settings className="w-5 h-5 text-slate-500" />
          <h2 className="text-lg font-bold text-slate-900">Class Defaults</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Max Class Size</label>
            <input type="number" min={1} value={settings.maxClassSize} onChange={e => update('maxClassSize', +e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Default Duration (min)</label>
            <input type="number" min={15} step={15} value={settings.defaultClassDuration} onChange={e => update('defaultClassDuration', +e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>
        </div>
      </section>

      {/* Feature Toggles */}
      <section className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-5">
          <Bell className="w-5 h-5 text-slate-500" />
          <h2 className="text-lg font-bold text-slate-900">Feature Toggles</h2>
        </div>
        <div className="space-y-4">
          {([
            { key: 'enableLiveClasses' as const, label: 'Live Courses', desc: 'Allow teachers to host live sessions' },
            { key: 'enableRecordedClasses' as const, label: 'Recorded Courses', desc: 'Allow uploading and sharing recorded content' },
            { key: 'enableAIHelper' as const, label: 'AI Homework Helper', desc: 'Enable AI-powered homework analysis' },
            { key: 'enableQuiz' as const, label: 'AI Quiz Generator', desc: 'Enable AI-powered quiz generation' },
            { key: 'allowTeacherRegistration' as const, label: 'Teacher Registration', desc: 'Allow new teacher sign-ups via the become-a-teacher form' },
            { key: 'requireTeacherVerification' as const, label: 'Require Teacher Verification', desc: 'Teachers must be verified before they can teach' },
          ] as const).map(toggle => (
            <div key={toggle.key} className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm font-medium text-slate-900">{toggle.label}</p>
                <p className="text-xs text-slate-400">{toggle.desc}</p>
              </div>
              <button
                onClick={() => update(toggle.key, !settings[toggle.key])}
                className={`relative w-11 h-6 rounded-full transition-colors ${settings[toggle.key] ? 'bg-secondary' : 'bg-slate-300'}`}
              >
                <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${settings[toggle.key] ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Maintenance */}
      <section className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-5">
          <Shield className="w-5 h-5 text-slate-500" />
          <h2 className="text-lg font-bold text-slate-900">Maintenance</h2>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-900">Maintenance Mode</p>
              <p className="text-xs text-slate-400">When enabled, only admins can access the platform</p>
            </div>
            <button
              onClick={() => update('maintenanceMode', !settings.maintenanceMode)}
              className={`relative w-11 h-6 rounded-full transition-colors ${settings.maintenanceMode ? 'bg-red-500' : 'bg-slate-300'}`}
            >
              <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${settings.maintenanceMode ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>
          {settings.maintenanceMode && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Maintenance Message</label>
              <textarea value={settings.maintenanceMessage} onChange={e => update('maintenanceMessage', e.target.value)} rows={2} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-secondary" />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
