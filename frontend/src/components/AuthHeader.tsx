import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, LogOut } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import auth, { User as UserType } from '../services/auth';

interface AuthHeaderProps {
  user: UserType | null;
  onLogin: (user: UserType) => void;
  onLogout: () => void;
}

const AuthHeader = ({ user, onLogout }: AuthHeaderProps) => {
  const navigate = useNavigate();
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      setIsVisible(currentScrollY < lastScrollY || currentScrollY < 100);
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  const handleLogout = () => {
    try {
      auth.logout();
      onLogout();
      navigate('/');
      toast.success('Logged out successfully');
    } catch (error) {
      toast.error('Failed to log out. Please try again.');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : -20 }}
      transition={{ duration: 0.2 }}
      className="fixed top-0 right-0 p-4 z-50 flex items-center gap-4"
    >
      {user ? (
        <div className="flex items-center gap-4">
          <Link
            to={`/${user.role}-dashboard`}
            className="text-white hover:text-white/90 transition-colors"
          >
            <span className="font-medium">{user.first_name || user.email}</span>
            <span className="text-sm opacity-75 ml-2">({user.role})</span>
          </Link>
          <button
            onClick={handleLogout}
            className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-full flex items-center gap-2 transition-colors"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Link
            to="/login"
            className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-full flex items-center gap-2 transition-colors"
          >
            <User size={18} />
            Sign In
          </Link>
          <Link
            to="/register"
            className="bg-white text-blue-600 px-4 py-2 rounded-full flex items-center gap-2 hover:bg-opacity-90 transition-colors"
          >
            Register
          </Link>
        </div>
      )}
    </motion.div>
  );
};

export default AuthHeader;