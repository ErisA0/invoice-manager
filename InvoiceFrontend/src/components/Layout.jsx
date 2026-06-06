import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, isAdmin } = useAuth();

  const isActive = (path) => location.pathname === path;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleMobileNav = (e, path) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside 
        className="fixed left-0 top-0 h-full w-56 bg-white shadow-xl z-10 hidden md:block border-r border-gray-200"
        style={{ backgroundColor: 'var(--sidebar-color, #f9fafb)' }}
      >
        <div className="p-4 border-b border-gray-200">
          <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Invoice Manager
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">Professional System</p>
        </div>
        <nav className="mt-4 space-y-1">
          <Link
            to="/"
            className={`flex items-center px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-all rounded-lg mx-2 ${
              isActive('/') ? 'bg-blue-50 text-blue-600 font-semibold' : ''
            }`}
            title="View dashboard with overview statistics"
          >
            <svg className="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            <div className="font-medium">Dashboard</div>
          </Link>
          <Link
            to="/customers"
            className={`flex items-center px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-all rounded-lg mx-2 ${
              isActive('/customers') ? 'bg-blue-50 text-blue-600 font-semibold' : ''
            }`}
            title="Manage customer database and contacts"
          >
            <svg className="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <div className="font-medium">Customers</div>
          </Link>
          <Link
            to="/invoices"
            className={`flex items-center px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-all rounded-lg mx-2 ${
              isActive('/invoices') ? 'bg-blue-50 text-blue-600 font-semibold' : ''
            }`}
            title="Create and manage invoices & quotes"
          >
            <svg className="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <div className="font-medium">Invoices</div>
          </Link>
          <Link
            to="/products"
            className={`flex items-center px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-all rounded-lg mx-2 ${
              isActive('/products') ? 'bg-blue-50 text-blue-600 font-semibold' : ''
            }`}
            title="Manage products, services, and inventory"
          >
            <svg className="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8 0v6l-8 4m0-10v6m0-6l-8-4m8 4l-8-4" />
            </svg>
            <div className="font-medium">Products</div>
          </Link>
          {/* Expenses removed per request */}
          <Link
            to="/wages"
            className={`flex items-center px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-all rounded-lg mx-2 ${
              isActive('/wages') ? 'bg-blue-50 text-blue-600 font-semibold' : ''
            }`}
            title="Manage staff wages and salaries"
          >
            <svg className="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="font-medium">Wages</div>
          </Link>
          <Link
            to="/reports"
            className={`flex items-center px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-all rounded-lg mx-2 ${
              isActive('/reports') ? 'bg-blue-50 text-blue-600 font-semibold' : ''
            }`}
            title="View financial reports and analytics"
          >
            <svg className="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <div className="font-medium">Reports</div>
          </Link>
          <div className="border-t border-gray-200 my-3 mx-2"></div>
          <Link
            to={user ? `/profile` : '/login'}
            className={`flex items-center px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-all rounded-lg mx-2 ${
              isActive('/profile') ? 'bg-blue-50 text-blue-600 font-semibold' : ''
            }`}
            title="View and edit your profile"
          >
            <svg className="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <div className="font-medium">Profile</div>
          </Link>
          {isAdmin() && (
            <>
              <div className="border-t border-gray-200 my-3 mx-2"></div>
              <div className="px-2 mb-2">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Administration</p>
              </div>
              <Link
                to="/users"
                className={`flex items-center px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-all rounded-lg mx-2 ${
                  isActive('/users') ? 'bg-blue-50 text-blue-600 font-semibold' : ''
                }`}
                title="Manage staff users and permissions"
              >
                <svg className="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                <div className="font-medium">Users</div>
              </Link>
              <Link
                to="/settings"
                className={`flex items-center px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-all rounded-lg mx-2 ${
                  isActive('/settings') ? 'bg-blue-50 text-blue-600 font-semibold' : ''
                }`}
                title="Configure company settings and branding"
              >
                <svg className="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <div className="font-medium">Settings</div>
              </Link>
            </>
          )}
        </nav>
        
        {/* User Info & Logout */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 bg-white">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-sm font-semibold text-gray-800">{user?.fullName || user?.username}</p>
              <p className="text-xs text-gray-500">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full mt-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded transition-colors flex items-center justify-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden bg-white shadow-lg p-4 mb-4">
        <h1 className="text-xl font-bold text-blue-600">Invoice Manager</h1>
        <nav className="mt-4 flex space-x-4 overflow-x-auto">
          <button
            onClick={(e) => handleMobileNav(e, '/')}
            className={`px-3 py-2 rounded whitespace-nowrap ${isActive('/') ? 'bg-blue-50 text-blue-600' : 'text-gray-700'}`}
          >
            Dashboard
          </button>
          <button
            onClick={(e) => handleMobileNav(e, '/customers')}
            className={`px-3 py-2 rounded whitespace-nowrap ${isActive('/customers') ? 'bg-blue-50 text-blue-600' : 'text-gray-700'}`}
          >
            Customers
          </button>
          <button
            onClick={(e) => handleMobileNav(e, '/invoices')}
            className={`px-3 py-2 rounded whitespace-nowrap ${isActive('/invoices') ? 'bg-blue-50 text-blue-600' : 'text-gray-700'}`}
          >
            Invoices
          </button>
          <button
            onClick={(e) => handleMobileNav(e, '/products')}
            className={`px-3 py-2 rounded whitespace-nowrap ${isActive('/products') ? 'bg-blue-50 text-blue-600' : 'text-gray-700'}`}
          >
            Products
          </button>
          {/* Expenses (mobile) removed per request */}
          <button
            onClick={(e) => handleMobileNav(e, '/reports')}
            className={`px-3 py-2 rounded whitespace-nowrap ${isActive('/reports') ? 'bg-blue-50 text-blue-600' : 'text-gray-700'}`}
          >
            Reports
          </button>
          <button
            onClick={(e) => handleMobileNav(e, '/settings')}
            className={`px-3 py-2 rounded whitespace-nowrap ${isActive('/settings') ? 'bg-blue-50 text-blue-600' : 'text-gray-700'}`}
          >
            Settings
          </button>
        </nav>
      </header>

      {/* Main Content */}
      <main className="md:ml-56 p-4 md:p-6 w-full md:w-[calc(100%-14rem)]">
        {children}
      </main>
    </div>
  );
}

