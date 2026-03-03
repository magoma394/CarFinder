import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

const BackToHome = () => {
  return (
    <Link
      to="/"
      className="fixed top-6 left-6 bg-white/90 backdrop-blur-sm text-blue-600 px-4 py-2 rounded-full shadow-lg hover:bg-white/100 transition-all flex items-center gap-2 group"
    >
      <Home size={20} className="group-hover:-translate-x-1 transition-transform" />
      <span>Back to Home</span>
    </Link>
  );
};

export default BackToHome;