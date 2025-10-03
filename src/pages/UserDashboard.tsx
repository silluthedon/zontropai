import React, { useState } from 'react';
import { User, Package, Search, LogOut } from 'lucide-react';
import { useAuth } from '../components/auth/AuthContext';
import UserProfile from '../components/user/UserProfile';
import OrderHistory from '../components/user/OrderHistory';
import OrderTracking from '../components/user/OrderTracking';
import toast from 'react-hot-toast';

const UserDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const { user, signOut } = useAuth();

  const handleLogout = async () => {
    try {
      await signOut();
      toast.success('Logged out successfully');
    } catch (error: any) {
      toast.error(error.message || 'Logout failed');
    }
  };

  const tabs = [
    { id: 'profile', label: 'My Profile', icon: <User size={20} /> },
    { id: 'orders', label: 'Order History', icon: <Package size={20} /> },
    { id: 'tracking', label: 'Track Order', icon: <Search size={20} /> },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-2 rounded-full">
                <User className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-800">
                  Customer Dashboard
                </h1>
                <p className="text-sm text-gray-500">
                  Welcome back, {user?.email?.split('@')[0] || 'User'}!
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <a
                href="/"
                className="text-gray-600 hover:text-blue-600 transition-colors text-sm"
              >
                ← Back to Store
              </a>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 bg-red-50 text-red-600 hover:bg-red-100 px-4 py-2 rounded-lg transition-colors font-medium"
              >
                <LogOut size={20} />
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Message */}
        <div className="bg-gradient-to-r from-primary-50 to-primary-100 rounded-2xl p-6 mb-8">
          <div className="flex items-center gap-4">
            <div className="bg-primary-100 p-2 rounded-full">
              <User className="w-8 h-8 text-primary-600" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-gray-800">
                Welcome to your dashboard, {user?.email?.split('@')[0] || 'User'}!
              </h1>
              <p className="text-gray-600">
                Manage your profile, view orders, and track deliveries
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="flex space-x-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div>
          {activeTab === 'profile' && <UserProfile />}
          {activeTab === 'orders' && <OrderHistory />}
          {activeTab === 'tracking' && <OrderTracking />}
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;