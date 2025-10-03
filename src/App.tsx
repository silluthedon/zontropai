import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './components/auth/AuthContext';
import { CartProvider } from './contexts/CartContext';
import Header from './components/Header';
import Hero from './components/Hero';
import Products from './components/Products';
import About from './components/About';
import Contact from './components/Contact';
import Footer from './components/Footer';
import AdminPage from './pages/AdminPage';
import UserDashboard from './pages/UserDashboard';
import CartSidebar from './components/cart/CartSidebar';
import CheckoutForm from './components/checkout/CheckoutForm';

const LandingPage: React.FC = () => {
  const [showCheckout, setShowCheckout] = useState(false);

  const handleNavigation = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="font-roboto">
      <Header onNavigate={handleNavigation} />
      <Hero onNavigate={handleNavigation} />
      <Products />
      <About />
      <Contact />
      <Footer onNavigate={handleNavigation} />
      <CartSidebar onCheckout={() => setShowCheckout(true)} />
      <CheckoutForm isOpen={showCheckout} onClose={() => setShowCheckout(false)} />
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <div className="min-h-screen">
          <Router>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/dashboard" element={<UserDashboard />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
          <Toaster position="top-right" />
        </div>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;