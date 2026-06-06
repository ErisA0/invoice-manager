import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ProfileList from './ProfileList';

export default function ProfileRedirect() {
    const navigate = useNavigate();
    const { user, loading, isAdmin } = useAuth();

    useEffect(() => {
        if (loading) return; // Wait for auth to load

        if (!user) {
            navigate('/login', { replace: true });
            return;
        }

        // Admin sees list, staff sees their own profile
        if (isAdmin()) {
            // Admin will see the ProfileList component
            return;
        } else {
            // Staff redirects to their own profile
            navigate(`/staff-profile/${user.id}`, { replace: true });
        }
    }, [user, loading, navigate, isAdmin]);

    // Show loading while checking
    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    // If admin, show profile list
    if (isAdmin()) {
        return <ProfileList />;
    }

    // Otherwise show loading (will redirect)
    return (
        <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
    );
}

