import { useState, useEffect } from 'react';
import { settingsAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import Button from '../components/Button';
import PageHeader from '../components/PageHeader';

export default function Settings() {
  const { success: showSuccess, error: showError } = useToast();
  const [settings, setSettings] = useState({
    companyName: '',
    companyLogoUrl: '',
    managerName: '',
    companyAddress: '',
    companyPhone: '',
    companyEmail: '',
    taxId: '',
    defaultNotes: '',
    defaultPaymentTerms: 30,
    defaultTaxRate: 0,
    // Branding and Theme (Admin only)
    // primaryColor: '#2563eb',
    // secondaryColor: '#7c3aed',
    // accentColor: '#10b981',
    // navbarColor: '#ffffff',
    // sidebarColor: '#f9fafb',
    // buttonColor: '#2563eb',
    themeMode: 'light',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [logoPreviewError, setLogoPreviewError] = useState(false);

  const getFullLogoUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const base = (import.meta.env.VITE_API_URL || 'http://localhost:5103').replace(/\/$/, '');
    return url.startsWith('/') ? `${base}${url}` : `${base}/${url}`;
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await settingsAPI.get();
      setSettings(response.data);
      setError(null);
    } catch (err) {
      setError('Failed to load settings');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      await settingsAPI.update(settings);
      
      // // Update theme 
      // updateTheme({
      //   primaryColor: settings.primaryColor || '#2563eb',
      //   secondaryColor: settings.secondaryColor || '#7c3aed',
      //   accentColor: settings.accentColor || '#10b981',
      //   navbarColor: settings.navbarColor || '#ffffff',
      //   sidebarColor: settings.sidebarColor || '#f9fafb',
      //   buttonColor: settings.buttonColor || '#2563eb',
      //   themeMode: settings.themeMode || 'light',
      // });
      
      showSuccess('Settings saved successfully!');
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to save settings';
      showError(errorMsg);
      setError(errorMsg);
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field, value) => {
    setSettings({ ...settings, [field]: value });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Settings"
        description="Configure your company information and default invoice settings"
      />

      <form onSubmit={handleSubmit} className="card p-6 space-y-6">
        <div>
          <h2 className="text-xl font-bold text-gray-800 mb-4 pb-3 border-b border-gray-200">Company Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Name *
              </label>
              <input
                type="text"
                required
                value={settings.companyName}
                onChange={(e) => handleChange('companyName', e.target.value)}
                    className="input-field"
                placeholder="Your Company Name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Logo
              </label>
              <div className="space-y-2">
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      try {
                        const formData = new FormData();
                        formData.append('file', file);
                        const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5103';
                        const response = await fetch(`${API_BASE_URL}/upload/logo`, {
                          method: 'POST',
                            headers: {
                              'X-Session-Id': localStorage.getItem('sessionId') || '',
                            },
                          body: formData,
                        });
                        if (response.ok) {
                            let data;
                            try { data = await response.json(); } catch (_) { data = null; }
                            let rawUrl = data?.url || data?.path || data?.filePath || data?.file || data?.location || null;
                            if (!rawUrl) {
                              const text = (await response.text()).trim();
                              if (text) rawUrl = text;
                            }
                            if (rawUrl) {
                              const normalized = rawUrl.startsWith('/') ? rawUrl : rawUrl;
                              handleChange('companyLogoUrl', normalized);
                              setLogoPreviewError(false);
                              // auto save the logo URL to settings
                              try {
                                const updatedSettings = { ...settings, companyLogoUrl: normalized };
                                await settingsAPI.update(updatedSettings);
                                setSettings(updatedSettings);
                                showSuccess('Logo uploaded and saved successfully!');
                              } catch (saveErr) {
                                console.error('Failed to auto-save logo URL:', saveErr);
                                showSuccess('Logo uploaded! Please click "Save Settings" to persist.');
                              }
                            } else {
                              showError('Upload succeeded but server did not return a file URL');
                            }
                        } else {
                            const errorData = await response.json().catch(() => ({ message: 'Upload failed' }));
                            showError(errorData.message || 'Failed to upload logo');
                        }
                      } catch (err) {
                        showError('Failed to upload logo');
                        console.error(err);
                      }
                    }
                  }}
                  className="input-field"
                />
                <input
                  type="url"
                  value={settings.companyLogoUrl}
                  onChange={(e) => handleChange('companyLogoUrl', e.target.value)}
                  className="input-field"
                  placeholder="Or enter logo URL"
                />
                {settings.companyLogoUrl && (
                  <div className="mt-3">
                    <p className="text-sm text-gray-600 mb-2 font-medium">Logo Preview:</p>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 bg-gray-50 flex items-center justify-center">
                      {!logoPreviewError ? (
                        <img
                          src={getFullLogoUrl(settings.companyLogoUrl)}
                          alt="Company Logo"
                          className="max-h-32 max-w-full object-contain"
                          onError={() => setLogoPreviewError(true)}
                        />
                      ) : (
                        <div className="text-sm text-gray-400">Logo preview unavailable</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Manager Name
              </label>
              <input
                type="text"
                value={settings.managerName}
                onChange={(e) => handleChange('managerName', e.target.value)}
                    className="input-field"
                placeholder="Manager Name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tax ID
              </label>
              <input
                type="text"
                value={settings.taxId}
                onChange={(e) => handleChange('taxId', e.target.value)}
                    className="input-field"
                placeholder="Tax ID or EIN"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Address
              </label>
              <textarea
                value={settings.companyAddress}
                onChange={(e) => handleChange('companyAddress', e.target.value)}
                rows="3"
                    className="input-field"
                placeholder="Street Address, City, State, ZIP"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Phone
              </label>
              <input
                type="tel"
                value={settings.companyPhone}
                onChange={(e) => handleChange('companyPhone', e.target.value)}
                    className="input-field"
                placeholder="(555) 123-4567"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Email
              </label>
              <input
                type="email"
                value={settings.companyEmail}
                onChange={(e) => handleChange('companyEmail', e.target.value)}
                    className="input-field"
                placeholder="contact@company.com"
              />
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-bold text-gray-800 mb-4 pb-3 border-b border-gray-200">Default Invoice Settings</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Default Payment Terms (Days)
              </label>
              <input
                type="number"
                min="0"
                value={settings.defaultPaymentTerms}
                onChange={(e) => handleChange('defaultPaymentTerms', parseInt(e.target.value) || 0)}
                    className="input-field"
                placeholder="30"
              />
              <p className="text-sm text-gray-500 mt-1">
                Default number of days until payment is due
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Default Tax Rate (%)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={settings.defaultTaxRate}
                onChange={(e) => handleChange('defaultTaxRate', parseFloat(e.target.value) || 0)}
                    className="input-field"
                placeholder="0.00"
              />
              <p className="text-sm text-gray-500 mt-1">
                Default tax rate applied to invoices
              </p>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Default Notes
              </label>
              <textarea
                value={settings.defaultNotes}
                onChange={(e) => handleChange('defaultNotes', e.target.value)}
                rows="4"
                    className="input-field"
                placeholder="Default notes or terms that appear on all invoices..."
              />
              <p className="text-sm text-gray-500 mt-1">
                This text will appear on all invoices unless overridden
              </p>
            </div>
          </div>
        </div>
          
        {/* <div>
          <h2 className="text-xl font-bold text-gray-800 mb-4 pb-3 border-b border-gray-200">Branding & Theme (Admin Only)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Primary Color
              </label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={settings.primaryColor || '#2563eb'}
                  onChange={(e) => handleChange('primaryColor', e.target.value)}
                  className="h-10 w-20 rounded border border-gray-300 cursor-pointer"
                />
                <input
                  type="text"
                  value={settings.primaryColor || '#2563eb'}
                  onChange={(e) => handleChange('primaryColor', e.target.value)}
                  className="input-field flex-1"
                  placeholder="#2563eb"
                />
              </div>
              <p className="text-sm text-gray-500 mt-1">Main brand color</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Secondary Color
              </label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={settings.secondaryColor || '#7c3aed'}
                  onChange={(e) => handleChange('secondaryColor', e.target.value)}
                  className="h-10 w-20 rounded border border-gray-300 cursor-pointer"
                />
                <input
                  type="text"
                  value={settings.secondaryColor || '#7c3aed'}
                  onChange={(e) => handleChange('secondaryColor', e.target.value)}
                  className="input-field flex-1"
                  placeholder="#7c3aed"
                />
              </div>
              <p className="text-sm text-gray-500 mt-1">Secondary brand color</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Accent Color
              </label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={settings.accentColor || '#10b981'}
                  onChange={(e) => handleChange('accentColor', e.target.value)}
                  className="h-10 w-20 rounded border border-gray-300 cursor-pointer"
                />
                <input
                  type="text"
                  value={settings.accentColor || '#10b981'}
                  onChange={(e) => handleChange('accentColor', e.target.value)}
                  className="input-field flex-1"
                  placeholder="#10b981"
                />
              </div>
              <p className="text-sm text-gray-500 mt-1">Accent/highlight color</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Button Color
              </label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={settings.buttonColor || '#2563eb'}
                  onChange={(e) => handleChange('buttonColor', e.target.value)}
                  className="h-10 w-20 rounded border border-gray-300 cursor-pointer"
                />
                <input
                  type="text"
                  value={settings.buttonColor || '#2563eb'}
                  onChange={(e) => handleChange('buttonColor', e.target.value)}
                  className="input-field flex-1"
                  placeholder="#2563eb"
                />
              </div>
              <p className="text-sm text-gray-500 mt-1">Primary button color</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Navbar Color
              </label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={settings.navbarColor || '#ffffff'}
                  onChange={(e) => handleChange('navbarColor', e.target.value)}
                  className="h-10 w-20 rounded border border-gray-300 cursor-pointer"
                />
                <input
                  type="text"
                  value={settings.navbarColor || '#ffffff'}
                  onChange={(e) => handleChange('navbarColor', e.target.value)}
                  className="input-field flex-1"
                  placeholder="#ffffff"
                />
              </div>
              <p className="text-sm text-gray-500 mt-1">Top navigation bar color</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sidebar Color
              </label>
              <div className="flex gap-2">
                <input
                  type="color"
                  value={settings.sidebarColor || '#f9fafb'}
                  onChange={(e) => handleChange('sidebarColor', e.target.value)}
                  className="h-10 w-20 rounded border border-gray-300 cursor-pointer"
                />
                <input
                  type="text"
                  value={settings.sidebarColor || '#f9fafb'}
                  onChange={(e) => handleChange('sidebarColor', e.target.value)}
                  className="input-field flex-1"
                  placeholder="#f9fafb"
                />
              </div>
              <p className="text-sm text-gray-500 mt-1">Sidebar background color</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Theme Mode
              </label>
              <select
                value={settings.themeMode || 'light'}
                onChange={(e) => handleChange('themeMode', e.target.value)}
                className="input-field"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
              <p className="text-sm text-gray-500 mt-1">Overall theme appearance</p>
            </div>
          </div>
        </div> */}

        <div className="flex justify-end pt-4 border-t border-gray-200">
          <Button
            type="submit"
            disabled={saving}
            variant="primary"
            size="lg"
            icon={
              saving ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              )
            }
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </form>
    </div>
  );
}

