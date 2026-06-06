import { useState, useEffect } from 'react';
// Note: navigation links replaced with modal view; react-router imports removed
import { staffProfilesAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import Button from '../components/Button';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import SearchBar from '../components/SearchBar';

export default function Wages() {
  const { success, error: showError } = useToast();
  const { isAdmin } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [filteredProfiles, setFilteredProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [wageSummary, setWageSummary] = useState({ totalStaff: 0, totalWages: 0, averageWage: 0 });
  const [showModal, setShowModal] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    userId: '',
    firstName: '',
    lastName: '',
    email: '',
    birthDate: '',
    address: '',
    city: '',
    country: '',
    idNumber: '',
    bankAccountNumber: '',
    bankName: '',
    wage: '',
    position: '',
    workingHoursPerWeek: 40,
    hireDate: '',
  });

  useEffect(() => {
    loadProfiles();
  }, []);

  useEffect(() => {
    filterProfiles();
  }, [profiles, searchTerm]);

  const loadProfiles = async () => {
    try {
      setLoading(true);
      const [profilesRes, summaryRes] = await Promise.all([
        staffProfilesAPI.getAll().catch(() => ({ data: [] })),
        staffProfilesAPI.getSummary().catch(() => ({ data: { totalStaff: 0, totalWages: 0, averageWage: 0 } }))
      ]);
      const profilesData = profilesRes.data || [];
      console.log('Loaded profiles:', profilesData.length);
      setProfiles(profilesData);
      setWageSummary(summaryRes.data || { totalStaff: 0, totalWages: 0, averageWage: 0 });
    } catch (err) {
      console.error('Profiles load error:', err);
      console.error('Error details:', err.response?.data);
      setProfiles([]);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to load staff profiles';
      if (err.response?.status !== 404) {
        showError(errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  const filterProfiles = () => {
    let filtered = profiles;
    if (searchTerm) {
      filtered = filtered.filter(profile =>
        profile.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        profile.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        profile.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        profile.position?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    setFilteredProfiles(filtered);
  };

  const handleCreate = () => {
    setSelectedProfile(null);
    setIsEditing(true);
    setFormData({
      userId: '',
      firstName: '',
      lastName: '',
      email: '',
      birthDate: '',
      address: '',
      city: '',
      country: '',
      idNumber: '',
      bankAccountNumber: '',
      bankName: '',
      wage: '',
      position: '',
      workingHoursPerWeek: 40,
      hireDate: '',
    });
    setShowModal(true);
  };

  const handleEdit = (profile) => {
    setIsEditing(true);
    setSelectedProfile(profile);
    setFormData({
      userId: profile.userId,
      firstName: profile.firstName || '',
      lastName: profile.lastName || '',
      email: profile.email || '',
      birthDate: profile.birthDate ? new Date(profile.birthDate).toISOString().split('T')[0] : '',
      address: profile.address || '',
      city: profile.city || '',
      country: profile.country || '',
      idNumber: profile.idNumber || '',
      bankAccountNumber: profile.bankAccountNumber || '',
      bankName: profile.bankName || '',
      wage: profile.wage || '',
      position: profile.position || '',
      workingHoursPerWeek: profile.workingHoursPerWeek || 40,
      hireDate: profile.hireDate ? new Date(profile.hireDate).toISOString().split('T')[0] : '',
    });
    setShowModal(true);
  };

  const handleView = (profile) => {
    setIsEditing(false);
    setSelectedProfile(profile);
    setFormData({
      userId: profile.userId,
      firstName: profile.firstName || '',
      lastName: profile.lastName || '',
      email: profile.email || '',
      birthDate: profile.birthDate ? new Date(profile.birthDate).toISOString().split('T')[0] : '',
      address: profile.address || '',
      city: profile.city || '',
      country: profile.country || '',
      idNumber: profile.idNumber || '',
      bankAccountNumber: profile.bankAccountNumber || '',
      bankName: profile.bankName || '',
      wage: profile.wage || '',
      position: profile.position || '',
      workingHoursPerWeek: profile.workingHoursPerWeek || 40,
      hireDate: profile.hireDate ? new Date(profile.hireDate).toISOString().split('T')[0] : '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const profileData = {
        ...formData,
        userId: parseInt(formData.userId),
        wage: parseFloat(formData.wage) || 0,
        workingHoursPerWeek: parseInt(formData.workingHoursPerWeek) || 40,
        birthDate: formData.birthDate ? new Date(formData.birthDate) : null,
        hireDate: formData.hireDate ? new Date(formData.hireDate) : null,
      };
      
      if (selectedProfile) {
        await staffProfilesAPI.update(selectedProfile.id, profileData);
        success('Staff profile updated successfully!');
      } else {
        await staffProfilesAPI.create(profileData);
        success('Staff profile created successfully!');
      }
      await loadProfiles();
      setShowModal(false);
      setSelectedProfile(null);
    } catch (err) {
      showError(err.response?.data?.message || 'Failed to save staff profile');
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this staff profile?')) {
      return;
    }
    try {
      await staffProfilesAPI.delete(id);
      success('Staff profile deleted successfully!');
      await loadProfiles();
    } catch (err) {
      showError('Failed to delete staff profile');
      console.error(err);
    }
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
        title="Staff Wages"
        description={isAdmin() ? "Manage staff profiles and wages" : "View your profile and wage information"}
      >
        {isAdmin() && (
          <Button
            onClick={handleCreate}
            variant="primary"
            size="lg"
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            }
          >
            Add Staff Profile
          </Button>
        )}
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-4">
          <p className="text-sm text-gray-600">Total Staff</p>
          <p className="text-2xl font-bold text-gray-800">{wageSummary.totalStaff || profiles.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-600">Monthly Wages</p>
          <p className="text-2xl font-bold text-gray-800">
            ${(wageSummary.totalWages || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-600">Average Wage</p>
          <p className="text-2xl font-bold text-gray-800">
            ${(wageSummary.averageWage || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      <SearchBar
        value={searchTerm}
        onChange={setSearchTerm}
        placeholder="Search by name, email, or position..."
      />

      {filteredProfiles.length === 0 ? (
        <EmptyState
          title="No staff profiles found"
          description={searchTerm ? "Try adjusting your search" : "Create your first staff profile"}
          actionLabel="Add Staff Profile"
          onAction={handleCreate}
        />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">User ID</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Name</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Position</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Email</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">Wage</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Hours/Week</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredProfiles.map((profile) => (
                <tr key={profile.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    {profile.userId ? (
                      <div className="text-sm font-mono text-gray-600 bg-gray-50 px-2 py-1 rounded inline-block">
                        #{profile.userId}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400 italic">No user</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleView(profile)}
                      className="font-medium text-blue-600 hover:text-blue-800 hover:underline block text-left"
                    >
                      {profile.firstName} {profile.lastName}
                    </button>
                    {(profile.city || profile.country) && (
                      <div className="text-sm text-gray-500">
                        {[profile.city, profile.country].filter(Boolean).join(', ')}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">{profile.position || 'N/A'}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{profile.email}</td>
                  <td className="px-4 py-3 text-right">
                    <span className="font-semibold text-gray-900">
                      ${parseFloat(profile.wage || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center text-sm text-gray-700">{profile.workingHoursPerWeek || 40}h</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end space-x-1">

                      {isAdmin() && (
                        <>
                          <button
                            onClick={() => handleEdit(profile)}
                            className="p-1.5 text-green-600 hover:bg-green-100 rounded transition-colors"
                            title="Edit"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDelete(profile.id)}
                            className="p-1.5 text-red-600 hover:bg-red-100 rounded transition-colors"
                            title="Delete"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false);
          setSelectedProfile(null);
          setIsEditing(false);
        }}
        title={selectedProfile ? (isEditing ? 'Edit Staff Profile' : 'Staff Profile') : 'Create Staff Profile'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">User ID *</label>
              <input
                type="number"
                required
                value={formData.userId}
                onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
                className="input-field"
                placeholder="Link to user account"
                disabled={!isEditing}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input-field"
                disabled={!isEditing}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">First Name *</label>
              <input
                type="text"
                required
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                className="input-field"
                disabled={!isEditing}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Last Name *</label>
              <input
                type="text"
                required
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                className="input-field"
                disabled={!isEditing}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Birth Date</label>
              <input
                type="date"
                value={formData.birthDate}
                onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                className="input-field"
                disabled={!isEditing}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">ID Number</label>
              <input
                type="text"
                value={formData.idNumber}
                onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
                className="input-field"
                disabled={!isEditing}
                placeholder="National ID or Passport"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="input-field"
              disabled={!isEditing}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="input-field"
                disabled={!isEditing}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Country</label>
              <input
                type="text"
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                className="input-field"
                disabled={!isEditing}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Bank Name</label>
              <input
                type="text"
                value={formData.bankName}
                onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                className="input-field"
                disabled={!isEditing}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Bank Account Number</label>
              <input
                type="text"
                value={formData.bankAccountNumber}
                onChange={(e) => setFormData({ ...formData, bankAccountNumber: e.target.value })}
                className="input-field"
                disabled={!isEditing}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Position *</label>
              <input
                type="text"
                required
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                className="input-field"
                disabled={!isEditing}
                placeholder="Job title"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Wage *</label>
              <input
                type="number"
                step="0.01"
                required
                min="0"
                value={formData.wage}
                onChange={(e) => setFormData({ ...formData, wage: e.target.value })}
                className="input-field"
                disabled={!isEditing}
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Hours/Week</label>
              <input
                type="number"
                min="0"
                max="168"
                value={formData.workingHoursPerWeek}
                onChange={(e) => setFormData({ ...formData, workingHoursPerWeek: e.target.value })}
                className="input-field"
                disabled={!isEditing}
                placeholder="40"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Hire Date</label>
            <input
              type="date"
              value={formData.hireDate}
              onChange={(e) => setFormData({ ...formData, hireDate: e.target.value })}
              className="input-field"
              disabled={!isEditing}
            />
          </div>
          {isEditing ? (
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setShowModal(false);
                  setSelectedProfile(null);
                  setIsEditing(false);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                {selectedProfile ? 'Update Profile' : 'Create Profile'}
              </Button>
            </div>
          ) : (
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setShowModal(false);
                  setSelectedProfile(null);
                }}
              >
                Close
              </Button>
              {isAdmin() && (
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => setIsEditing(true)}
                >
                  Edit Profile
                </Button>
              )}
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
}

