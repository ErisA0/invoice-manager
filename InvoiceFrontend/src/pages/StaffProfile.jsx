import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { staffProfilesAPI, usersAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import PageHeader from '../components/PageHeader';
import Modal from '../components/Modal';

export default function StaffProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { success, error: showError } = useToast();
  const { user: currentUser, isAdmin } = useAuth();
  const [profile, setProfile] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [formData, setFormData] = useState({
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
    bonuses: '',
    position: '',
    workingHoursPerWeek: 40,
    hireDate: '',
  });

  useEffect(() => {
    loadProfile();
  }, [id]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const response = await staffProfilesAPI.getById(id);
      const responseData = response.data;
      
      // Backend returns { user, profile: null } if profile doesn't exist but user does
      // Or just the profile object if it exists
      if (responseData && typeof responseData === 'object' && 'user' in responseData && !responseData.profile) {
        // Profile doesn't exist yet, but user does - show user info and allow creating profile
        setUser(responseData.user);
        setProfile(null);
        setFormData({
          firstName: responseData.user.fullName?.split(' ')[0] || '',
          lastName: responseData.user.fullName?.split(' ').slice(1).join(' ') || '',
          email: responseData.user.email || '',
          birthDate: '',
          address: '',
          city: '',
          country: '',
          idNumber: '',
          bankAccountNumber: '',
          bankName: '',
          wage: '',
          bonuses: '',
          position: '',
          workingHoursPerWeek: 40,
          hireDate: '',
        });
        setLoading(false);
        return;
      }

      if (responseData && (responseData.id || responseData.firstName)) {
        const profileData = responseData;
        setProfile(profileData);
        
        if (profileData.userId) {
          try {
            const userResponse = await usersAPI.getById(profileData.userId);
            setUser(userResponse.data);
          } catch (err) {
            console.error('Failed to load user:', err);
            if (profileData.user) {
              setUser(profileData.user);
            }
          }
        } else if (profileData.user) {
          setUser(profileData.user);
        }

        setFormData({
          firstName: profileData.firstName || '',
          lastName: profileData.lastName || '',
          email: profileData.email || '',
          birthDate: profileData.birthDate ? new Date(profileData.birthDate).toISOString().split('T')[0] : '',
          address: profileData.address || '',
          city: profileData.city || '',
          country: profileData.country || '',
          idNumber: profileData.idNumber || '',
          bankAccountNumber: profileData.bankAccountNumber || '',
          bankName: profileData.bankName || '',
          wage: profileData.wage?.toString() || '0',
          bonuses: profileData.bonuses?.toString() || '0',
          position: profileData.position || '',
          workingHoursPerWeek: profileData.workingHoursPerWeek || 40,
          hireDate: profileData.hireDate ? new Date(profileData.hireDate).toISOString().split('T')[0] : '',
        });
        setLoading(false);
        return;
      }
      
      throw new Error('Unexpected response format');
    } catch (err) {
      console.error('Profile load error:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to load staff profile';
      
      if (currentUser && id && parseInt(id) === currentUser.id) {
        try {
          const userResponse = await usersAPI.getById(currentUser.id);
          setUser(userResponse.data);
          setProfile(null);
          setFormData({
            firstName: userResponse.data.fullName?.split(' ')[0] || '',
            lastName: userResponse.data.fullName?.split(' ').slice(1).join(' ') || '',
            email: userResponse.data.email || '',
            birthDate: '',
            address: '',
            city: '',
            country: '',
            idNumber: '',
            bankAccountNumber: '',
            bankName: '',
            wage: '',
            bonuses: '',
            position: '',
            workingHoursPerWeek: 40,
            hireDate: '',
          });
          setLoading(false);
          return;
        } catch (userErr) {
          console.error('Failed to load user:', userErr);
        }
      }
      

      if (isAdmin()) {
        showError(errorMsg);
        navigate('/users');
      } else {
        showError(errorMsg);
        navigate('/');
      }
    } finally {
      setLoading(false);
    }
  };

  const canEdit = () => {
    if (!currentUser) return false;
    if (!profile && user) {
      return isAdmin() || (user.id === currentUser.id);
    }
    if (!profile) return false;
    return isAdmin() || (profile.userId === currentUser.id);
  };

  const handleEdit = () => {
    if (canEdit()) {
      setShowEditModal(true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const birthDate = formData.birthDate && formData.birthDate.trim() 
        ? new Date(formData.birthDate).toISOString() 
        : null;
      const hireDate = formData.hireDate && formData.hireDate.trim() 
        ? new Date(formData.hireDate).toISOString() 
        : null;
      
      const profileData = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        birthDate: birthDate,
        address: formData.address.trim() || '',
        city: formData.city.trim() || '',
        country: formData.country.trim() || '',
        idNumber: formData.idNumber.trim() || '',
        bankAccountNumber: formData.bankAccountNumber.trim() || '',
        bankName: formData.bankName.trim() || '',
        position: formData.position.trim(),
        workingHoursPerWeek: parseInt(formData.workingHoursPerWeek) || 40,
        hireDate: hireDate,
      };
      
      if (profile) {
        // Update existing profile
        if (isAdmin()) {
          if (profile.userId) {
            profileData.userId = profile.userId;
          }
          profileData.wage = parseFloat(formData.wage) || 0;
          profileData.bonuses = parseFloat(formData.bonuses) || 0;
        }
        await staffProfilesAPI.update(profile.id, profileData);
        success('Profile updated successfully!');
      } else {
        // Create new profile - need userId for creation
        const targetUserId = user?.id || currentUser?.id;
        if (!targetUserId) {
          showError('User ID is required to create a profile');
          return;
        }
        
        if (!profileData.firstName || !profileData.lastName || !profileData.email || !profileData.position) {
          showError('Please fill in all required fields (First Name, Last Name, Email, Position)');
          return;
        }
        
        const createData = {
          ...profileData,
          userId: targetUserId,
          wage: isAdmin() ? (parseFloat(formData.wage) || 0) : 0,
          bonuses: isAdmin() ? (parseFloat(formData.bonuses) || 0) : 0,
        };
        
        console.log('Creating profile with data:', JSON.stringify(createData, null, 2));
        await staffProfilesAPI.create(createData);
        success('Profile created successfully!');
      }
      
      setShowEditModal(false);
      await loadProfile();
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.response?.data?.title || err.message || 'Failed to save profile';
      showError(errorMessage);
      console.error('Profile save error:', err);
      console.error('Error response:', err.response?.data);
      console.error('Request data that failed:', profile ? 'update' : 'create', profile || user);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!profile && !user && !loading) {
    return (
      <div className="space-y-4">
        <PageHeader title="Profile Not Found" />
        <div className="card p-6 text-center">
          <p className="text-gray-600">Staff profile not found.</p>
          {isAdmin() ? (
            <Button onClick={() => navigate('/users')} variant="primary" className="mt-4">
              Back to Users
            </Button>
          ) : (
            <Button onClick={() => navigate('/')} variant="primary" className="mt-4">
              Back to Dashboard
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (!profile && user && !isAdmin()) {
    return (
      <div className="space-y-4">
        <PageHeader
          title={user.fullName || user.username}
          description="Staff Profile"
        />
        
        <div className="card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">First Name *</label>
                <input
                  type="text"
                  required
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  className="input-field"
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
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Birth Date</label>
                <input
                  type="date"
                  value={formData.birthDate}
                  onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ID Number</label>
                <input
                  type="text"
                  value={formData.idNumber}
                  onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
                  className="input-field"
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
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Country</label>
                <input
                  type="text"
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  className="input-field"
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
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Bank Account Number</label>
                <input
                  type="text"
                  value={formData.bankAccountNumber}
                  onChange={(e) => setFormData({ ...formData, bankAccountNumber: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Position *</label>
                <input
                  type="text"
                  required
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  className="input-field"
                  placeholder="Job title"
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
                  placeholder="40"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Wage</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.wage}
                  className="input-field bg-gray-100 cursor-not-allowed"
                  placeholder="0.00"
                  disabled
                  readOnly
                />
                <p className="text-xs text-gray-500 mt-1">Only admins can change wages</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Bonuses</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.bonuses}
                  className="input-field bg-gray-100 cursor-not-allowed"
                  placeholder="0.00"
                  disabled
                  readOnly
                />
                <p className="text-xs text-gray-500 mt-1">Only admins can change bonuses</p>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Hire Date</label>
              <input
                type="date"
                value={formData.hireDate}
                onChange={(e) => setFormData({ ...formData, hireDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
              <Button type="submit" variant="primary">
                Save Profile
              </Button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (!profile && user && isAdmin()) {
    return (
      <div className="space-y-4">
        <PageHeader
          title={user.fullName || user.username}
          description="Create Staff Profile"
        >
          <Button onClick={() => setShowEditModal(true)} variant="primary" size="lg">
            Create Profile
          </Button>
        </PageHeader>

        <div className="card p-6">
          <div className="text-center py-8">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">No Profile Yet</h3>
            <p className="text-gray-600 mb-4">This user doesn't have a staff profile yet.</p>
            <p className="text-sm text-gray-500 mb-6">Username: @{user.username}</p>
            <Button onClick={() => setShowEditModal(true)} variant="primary">
              Create Profile
            </Button>
          </div>
        </div>

        {/* Create Profile Modal */}
        <Modal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          title="Create Staff Profile"
          size="lg"
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">First Name *</label>
                <input
                  type="text"
                  required
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  className="input-field"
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
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Birth Date</label>
                <input
                  type="date"
                  value={formData.birthDate}
                  onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ID Number</label>
                <input
                  type="text"
                  value={formData.idNumber}
                  onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
                  className="input-field"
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
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Country</label>
                <input
                  type="text"
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  className="input-field"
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
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Bank Account Number</label>
                <input
                  type="text"
                  value={formData.bankAccountNumber}
                  onChange={(e) => setFormData({ ...formData, bankAccountNumber: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Position *</label>
                <input
                  type="text"
                  required
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  className="input-field"
                  placeholder="Job title"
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
                  placeholder="40"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Wage *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  min="0"
                  value={formData.wage}
                  onChange={(e) => setFormData({ ...formData, wage: e.target.value })}
                  className="input-field"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Bonuses</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.bonuses}
                  onChange={(e) => setFormData({ ...formData, bonuses: e.target.value })}
                  className="input-field"
                  placeholder="0.00"
                />
                <p className="text-xs text-gray-500 mt-1">Additional compensation and bonuses</p>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Hire Date</label>
              <input
                type="date"
                value={formData.hireDate}
                onChange={(e) => setFormData({ ...formData, hireDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowEditModal(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Create Profile
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  if (!isAdmin() && profile) {
    return (
      <div className="space-y-4">
        <PageHeader
          title={`${profile.firstName} ${profile.lastName}`}
          description={profile.position || 'Staff Profile'}
        />
        
        <div className="card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">First Name *</label>
                <input
                  type="text"
                  required
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  className="input-field"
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
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Birth Date</label>
                <input
                  type="date"
                  value={formData.birthDate}
                  onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ID Number</label>
                <input
                  type="text"
                  value={formData.idNumber}
                  onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
                  className="input-field"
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
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Country</label>
                <input
                  type="text"
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  className="input-field"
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
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Bank Account Number</label>
                <input
                  type="text"
                  value={formData.bankAccountNumber}
                  onChange={(e) => setFormData({ ...formData, bankAccountNumber: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Position *</label>
                <input
                  type="text"
                  required
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  className="input-field"
                  placeholder="Job title"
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
                  placeholder="40"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Wage</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.wage}
                  className="input-field bg-gray-100 cursor-not-allowed"
                  placeholder="0.00"
                  disabled
                  readOnly
                />
                <p className="text-xs text-gray-500 mt-1">Only admins can change wages</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Bonuses</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.bonuses}
                  className="input-field bg-gray-100 cursor-not-allowed"
                  placeholder="0.00"
                  disabled
                  readOnly
                />
                <p className="text-xs text-gray-500 mt-1">Only admins can change bonuses</p>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Hire Date</label>
              <input
                type="date"
                value={formData.hireDate}
                onChange={(e) => setFormData({ ...formData, hireDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
              <Button type="submit" variant="primary">
                Save Profile
              </Button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // For admin users, show the read-only view with edit button
  return (
    <div className="space-y-4">
      <PageHeader
        title={`${profile.firstName} ${profile.lastName}`}
        description={profile.position || 'Staff Profile'}
      >
        {canEdit() && (
          <Button onClick={handleEdit} variant="primary" size="lg">
            Edit Profile
          </Button>
        )}
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Personal Information */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">
            Personal Information
          </h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase">Full Name</label>
              <p className="text-sm text-gray-900 font-medium">{profile.firstName} {profile.lastName}</p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase">Email</label>
              <p className="text-sm text-gray-900">{profile.email}</p>
            </div>
            {user && (
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">Username</label>
                <p className="text-sm text-gray-900">@{user.username}</p>
              </div>
            )}
            {profile.birthDate && (
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">Birth Date</label>
                <p className="text-sm text-gray-900">{new Date(profile.birthDate).toLocaleDateString()}</p>
              </div>
            )}
            {profile.idNumber && (
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">ID Number</label>
                <p className="text-sm text-gray-900">{profile.idNumber}</p>
              </div>
            )}
          </div>
        </div>

        {/* Address Information */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">
            Address
          </h3>
          <div className="space-y-3">
            {profile.address && (
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">Street Address</label>
                <p className="text-sm text-gray-900">{profile.address}</p>
              </div>
            )}
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase">City</label>
              <p className="text-sm text-gray-900">{profile.city || 'N/A'}</p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase">Country</label>
              <p className="text-sm text-gray-900">{profile.country || 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* Employment Information */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">
            Employment
          </h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase">Position</label>
              <p className="text-sm text-gray-900 font-medium">{profile.position || 'N/A'}</p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase">Monthly Wage</label>
              <p className="text-lg text-gray-900 font-bold">
                ${parseFloat(profile.wage || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            {profile.bonuses > 0 && (
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">Bonuses</label>
                <p className="text-lg text-green-600 font-bold">
                  ${parseFloat(profile.bonuses || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            )}
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase">Total Compensation</label>
              <p className="text-xl text-blue-600 font-bold">
                ${(parseFloat(profile.wage || 0) + parseFloat(profile.bonuses || 0)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase">Working Hours/Week</label>
              <p className="text-sm text-gray-900">{profile.workingHoursPerWeek || 40} hours</p>
            </div>
            {profile.hireDate && (
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">Hire Date</label>
                <p className="text-sm text-gray-900">{new Date(profile.hireDate).toLocaleDateString()}</p>
              </div>
            )}
          </div>
        </div>

        {/* Banking Information */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">
            Banking Information
          </h3>
          <div className="space-y-3">
            {profile.bankName && (
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">Bank Name</label>
                <p className="text-sm text-gray-900">{profile.bankName}</p>
              </div>
            )}
            {profile.bankAccountNumber && (
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase">Account Number</label>
                <p className="text-sm text-gray-900 font-mono">{profile.bankAccountNumber}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Staff Profile"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">First Name *</label>
              <input
                type="text"
                required
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                className="input-field"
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
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Birth Date</label>
              <input
                type="date"
                value={formData.birthDate}
                onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">ID Number</label>
              <input
                type="text"
                value={formData.idNumber}
                onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
                className="input-field"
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
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Country</label>
              <input
                type="text"
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                className="input-field"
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
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Bank Account Number</label>
              <input
                type="text"
                value={formData.bankAccountNumber}
                onChange={(e) => setFormData({ ...formData, bankAccountNumber: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Position *</label>
              <input
                type="text"
                required
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                className="input-field"
                placeholder="Job title"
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
                placeholder="40"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Wage {isAdmin() ? '*' : ''}</label>
              <input
                type="number"
                step="0.01"
                required={isAdmin()}
                min="0"
                value={formData.wage}
                onChange={(e) => setFormData({ ...formData, wage: e.target.value })}
                className={`input-field ${!isAdmin() ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                placeholder="0.00"
                disabled={!isAdmin()}
                readOnly={!isAdmin()}
              />
              {!isAdmin() && (
                <p className="text-xs text-gray-500 mt-1">Only admins can change wages</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Bonuses</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.bonuses}
                onChange={(e) => setFormData({ ...formData, bonuses: e.target.value })}
                className={`input-field ${!isAdmin() ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                placeholder="0.00"
                disabled={!isAdmin()}
                readOnly={!isAdmin()}
              />
              {!isAdmin() && (
                <p className="text-xs text-gray-500 mt-1">Only admins can change bonuses</p>
              )}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Hire Date</label>
            <input
              type="date"
              value={formData.hireDate}
              onChange={(e) => setFormData({ ...formData, hireDate: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowEditModal(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Update Profile
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
