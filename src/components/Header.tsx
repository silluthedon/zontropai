import React, { useState } from 'react';
import { Menu, X, User, LogOut, Shield } from 'lucide-react';
import { useAuth } from './auth/AuthContext';
import LoginModal from './auth/LoginModal';
import CartButton from './cart/CartButton';
import { Link } from 'react-router-dom';

interface HeaderProps {
  onNavigate: (section: string) => void;
}

const Header: React.FC<HeaderProps> = ({ onNavigate }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const { user, signOut } = useAuth();

  const navigationItems = [
    { label: 'Home', id: 'hero' },
    { label: 'Products', id: 'products' },
    { label: 'About', id: 'about' },
    { label: 'Contact', id: 'contact' },
  ];

  const handleNavClick = (sectionId: string) => {
    onNavigate(sectionId);
    setIsMenuOpen(false);
  };

  const handleLogout = async () => {
    try {
      await signOut();
      window.location.href = '/';
    } catch (error) {
      window.location.href = '/';
    }
  };

  return (
    <>
      <header className="bg-white shadow-lg sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            {/* Logo */}
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-primary-600">
                যন্ত্রপাতি <span className="text-primary-500 text-sm">powered by Zantrik</span>
              </h1>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-8">
              {navigationItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className="text-gray-700 hover:text-primary-600 transition-colors duration-200 font-medium"
                >
                  {item.label}
                </button>
              ))}
              <CartButton />
              
              {/* User Authentication */}
              {user ? (
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <User size={16} />
                    <span>Welcome, {user.email?.split('@')[0] || 'User'}</span>
                  </div>
                  <Link
                    to="/dashboard"
                    className="flex items-center gap-2 bg-primary-50 text-primary-600 hover:bg-primary-100 px-3 py-2 rounded-lg transition-colors duration-200 font-medium"
                  >
                    <User size={18} />
                    Dashboard
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 text-gray-600 hover:text-red-600 transition-colors duration-200 font-medium"
                  >
                    <LogOut size={18} />
                    Logout
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowLoginModal(true)}
                  className="flex items-center gap-2 bg-primary-50 text-primary-600 hover:bg-primary-100 px-3 py-2 rounded-lg transition-colors duration-200 font-medium"
                >
                  <User size={18} />
                  Customer Login
                </button>
              )}
              
              {/* Admin Access Link */}
              <Link
                to="/admin"
                className="flex items-center gap-2 bg-red-50 text-red-600 hover:bg-red-100 px-3 py-2 rounded-lg transition-colors duration-200 font-medium text-sm"
              >
                <Shield size={16} />
                Admin
              </Link>
            </nav>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>

          {/* Mobile Navigation */}
          {isMenuOpen && (
            <nav className="md:hidden mt-4 pb-4 border-t pt-4">
              {navigationItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className="block w-full text-left py-2 text-gray-700 hover:text-blue-600 transition-colors duration-200"
                >
                  {item.label}
                </button>
              ))}
              <div className="mt-4">
                <CartButton />
              </div>
              
              {/* Mobile User Authentication */}
              {user ? (
                <div className="mt-4 pt-4 border-t space-y-2">
                  <div className="text-sm text-gray-600 py-2">
                    Welcome, {user.email?.split('@')[0] || 'User'}
                  </div>
                  <Link
                    to="/dashboard"
                    className="block w-full text-left py-2 text-gray-700 hover:text-primary-600 transition-colors duration-200"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Dashboard
                  </Link>
                  <button
                    onClick={() => {
                      handleLogout();
                      setIsMenuOpen(false);
                    }}
                    className="w-full mt-4 pt-4 border-t text-left py-2 text-primary-600 hover:text-primary-700 transition-colors duration-200 font-medium"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setShowLoginModal(true);
                    setIsMenuOpen(false);
                  }}
                  className="w-full mt-4 pt-4 border-t text-left py-2 text-gray-700 hover:text-primary-600 transition-colors duration-200"
                >
                  Login / Sign Up
                </button>
              )}
              
              {/* Mobile Admin Link */}
              <Link
                to="/admin"
                className="block w-full mt-2 pt-2 border-t text-left py-2 text-red-600 hover:text-red-700 transition-colors duration-200 font-medium"
                onClick={() => setIsMenuOpen(false)}
              >
                Admin Access
              </Link>
            </nav>
          )}
        </div>
      </header>
      
      <LoginModal isOpen={showLoginModal} onClose={() => setShowLoginModal(false)} />
    </>
  );
};

export default Header;