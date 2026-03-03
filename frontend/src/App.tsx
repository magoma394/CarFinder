import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import AdminPanel from './pages/AdminPanel';
import BuyerDashboard from './pages/BuyerDashboard';
import SellerDashboard from './pages/SellerDashboard';
import DealerDashboard from './pages/DealerDashboard';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ChatBot from './components/ChatBot';
import CarTypePage from './pages/CarTypePage';
import ChatPage from './pages/ChatPage';
import CarDetailsPage from './pages/CarDetailsPage';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import TermsPage from './pages/TermsPage';
import PrivacyPage from './pages/PrivacyPage';
import auth from './services/auth';
import { Toaster } from 'sonner';

const App = () => {
  // Redirect authenticated users from login/register pages
  const AuthRoute = ({ children }: { children: React.ReactNode }) => {
    const isAuthenticated = auth.isAuthenticated();
    if (isAuthenticated) {
      const user = auth.getUser();
      const redirectPath = auth.redirectBasedOnRole(user?.role || '');
      return <Navigate to={redirectPath} replace />;
    }
    return <>{children}</>;
  };

  return (
    <Router>
      <Toaster position="top-right" expand={true} richColors />
      <Routes>
        {/* Auth Routes */}
        <Route
          path="/login"
          element={
            <AuthRoute>
              <LoginPage />
            </AuthRoute>
          }
        />
        <Route
          path="/register"
          element={
            <AuthRoute>
              <RegisterPage />
            </AuthRoute>
          }
        />
        
        {/* Protected Routes */}
        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminPanel />
            </ProtectedRoute>
          }
        />
        <Route
          path="/buyer-dashboard"
          element={
            <ProtectedRoute requiredRole="buyer">
              <BuyerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller-dashboard"
          element={
            <ProtectedRoute requiredRole="seller">
              <SellerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dealer-dashboard"
          element={
            <ProtectedRoute requiredRole="dealer">
              <DealerDashboard />
            </ProtectedRoute>
          }
        />
        
        {/* Public Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/cars/:id" element={<CarDetailsPage />} />
        <Route path="/type/:type" element={<CarTypePage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />

        {/* 404 Route */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Router>
  );
};

export default App;