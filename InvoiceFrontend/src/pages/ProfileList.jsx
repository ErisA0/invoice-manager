import { useState, useEffect } from 'react';
import { staffProfilesAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/PageHeader';
import SearchBar from '../components/SearchBar';
import EmptyState from '../components/EmptyState';
import Button from '../components/Button';
import Modal from '../components/Modal';

export default function ProfileList() {
    const { success, error: showError } = useToast();
    const { isAdmin } = useAuth();
    const [profiles, setProfiles] = useState([]);
    const [filteredProfiles, setFilteredProfiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [wageSummary, setWageSummary] = useState({ totalStaff: 0, totalWages: 0, averageWage: 0 });
    const [showModal, setShowModal] = useState(false);
    const [selectedProfile, setSelectedProfile] = useState(null);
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

    const handleEdit = (profile) => {
        setSelectedProfile(profile);
        setFormData({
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
            wage: profile.wage?.toString() || '0',
            bonuses: profile.bonuses?.toString() || '0',
            position: profile.position || '',
            workingHoursPerWeek: profile.workingHoursPerWeek || 40,
            hireDate: profile.hireDate ? new Date(profile.hireDate).toISOString().split('T')[0] : '',
        });
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (!selectedProfile) return;

            const birthDate = formData.birthDate ? new Date(formData.birthDate) : null;
            const hireDate = formData.hireDate ? new Date(formData.hireDate) : null;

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
                wage: parseFloat(formData.wage) || 0,
                bonuses: parseFloat(formData.bonuses) || 0,
                position: formData.position.trim(),
                workingHoursPerWeek: parseInt(formData.workingHoursPerWeek) || 40,
                hireDate: hireDate,
            };

            await staffProfilesAPI.update(selectedProfile.id, profileData);
            success('Profile updated successfully!');
            await loadProfiles();
            setShowModal(false);
            setSelectedProfile(null);
        } catch (err) {
            showError(err.response?.data?.message || 'Failed to update profile');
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
                title="Staff Profiles"
                description="View and manage all staff profiles"
            />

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
                    description={searchTerm ? "Try adjusting your search" : "No profiles available"}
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
                                            onClick={() => handleEdit(profile)}
                                            className="font-medium text-blue-600 hover:text-blue-800 hover:underline text-left block"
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
                                        {/* Name is clickable, no separate view button needed */}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Edit Modal */}
            <Modal
                isOpen={showModal}
                onClose={() => {
                    setShowModal(false);
                    setSelectedProfile(null);
                }}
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
                    <div className="grid grid-cols-3 gap-4">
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
                            <label className="block text-sm font-medium text-gray-700 mb-2">Wage *</label>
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
                    </div>
                    <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={() => {
                                setShowModal(false);
                                setSelectedProfile(null);
                            }}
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

