import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, User, LogOut, Facebook, Twitter, Instagram, Linkedin, Mail, Phone } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Toaster, toast } from 'sonner';
import ChatBot from '../components/ChatBot';
import CarTypeGrid from '../components/CarTypeGrid';
import api, { Car } from '../services/api';
import auth from '../services/auth';

interface SearchResult extends Car {}

const HomePage = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchTimeout = useRef<NodeJS.Timeout>();
  const [user, setUser] = useState(auth.getUser());
  const [scrollY, setScrollY] = useState(0);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    if (query.trim()) {
      setIsLoading(true);
      searchTimeout.current = setTimeout(async () => {
        try {
          const results = await api.searchCars({ query });
          setSearchResults(results);
          setShowResults(true);
        } catch (error) {
          console.error('Error searching cars:', error);
          toast.error('Failed to search cars. Please try again.');
          setSearchResults([]);
        } finally {
          setIsLoading(false);
        }
      }, 300);
    } else {
      setSearchResults([]);
      setShowResults(false);
      setIsLoading(false);
    }
  };

  const handleCarSelect = (carId: string) => {
    setShowResults(false);
    setSearchQuery('');
    navigate(`/cars/${carId}`);
  };

  const handleLogout = () => {
    auth.logout();
    setUser(null);
    toast.success('Logged out successfully');
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const headerOpacity = Math.max(0, Math.min(1, scrollY / 200));

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-blue-500 to-cyan-500">
      {/* Fixed Header */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="fixed top-0 left-0 right-0 z-50 transition-colors duration-300"
        style={{
          backgroundColor: `rgba(255, 255, 255, ${headerOpacity})`,
          boxShadow: headerOpacity > 0 ? '0 2px 4px rgba(0, 0, 0, 0.1)' : 'none'
        }}
      >
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="text-2xl font-bold text-white transition-colors" style={{
            color: headerOpacity > 0.5 ? '#1a365d' : 'white'
          }}>
            CarFinder
          </Link>
          
          <div className="flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-4">
                <Link
                  to={`/${user.role}-dashboard`}
                  className="text-white hover:text-white/90 transition-colors"
                  style={{ color: headerOpacity > 0.5 ? '#1a365d' : 'white' }}
                >
                  <span className="font-medium">{user.first_name || user.email}</span>
                  <span className="text-sm opacity-75 ml-2">({user.role})</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full flex items-center gap-2 transition-colors"
                  style={{
                    backgroundColor: headerOpacity > 0.5 ? 'rgba(26, 54, 93, 0.1)' : 'rgba(255, 255, 255, 0.1)',
                    color: headerOpacity > 0.5 ? '#1a365d' : 'white'
                  }}
                >
                  <LogOut size={18} />
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full flex items-center gap-2 transition-colors"
                  style={{
                    backgroundColor: headerOpacity > 0.5 ? 'rgba(26, 54, 93, 0.1)' : 'rgba(255, 255, 255, 0.1)',
                    color: headerOpacity > 0.5 ? '#1a365d' : 'white'
                  }}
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
          </div>
        </div>
      </motion.div>

      {/* Hero Section */}
      <div className="relative min-h-screen flex items-start justify-center pt-80">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <motion.h1
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-7xl font-bold text-white mb-16 leading-tight"
          >
            Let's find your perfect car
          </motion.h1>

          <div ref={searchRef} className="relative max-w-2xl mx-auto mt-8">
            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
              {isLoading ? (
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-gray-400 border-t-transparent" />
              ) : (
                <Search className="h-6 w-6 text-gray-400" />
              )}
            </div>
            <motion.input
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              onFocus={() => setShowResults(true)}
              placeholder="Search by brand, model, or type..."
              className="w-full pl-12 pr-4 py-4 rounded-full shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg"
            />

            <AnimatePresence>
              {searchResults.length > 0 && showResults && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute w-full mt-2 bg-white rounded-2xl shadow-2xl overflow-hidden z-50 max-h-[70vh] overflow-y-auto"
                >
                  {searchResults.map((car) => (
                    <motion.div
                      key={`${car.id}-${car.brand}-${car.name}`}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="cursor-pointer hover:bg-gray-50 border-b transition-colors"
                      onClick={() => handleCarSelect(car.id)}
                    >
                      <div className="p-4 flex items-center gap-4">
                        <div className="w-24 h-24 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden">
                          <img
                            src={car.photoLink || car.photos?.[0] || 'https://via.placeholder.com/96?text=No+Image'}
                            alt={`${car.brand} ${car.name}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.src = 'https://via.placeholder.com/96?text=No+Image';
                            }}
                          />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 text-lg">
                            {car.brand} {car.name}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${
                                car.condition === 'New'
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-blue-100 text-blue-800'
                              }`}
                            >
                              {car.condition}
                            </span>
                            <span className="text-sm text-gray-600">
                              {car.type || car.bodyType}
                            </span>
                          </div>
                          <p className="text-lg font-medium text-blue-600 mt-1">
                            {car.officialPrice || car.price || 'Price on request'}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320">
            <path
              fill="white"
              fillOpacity="1"
              d="M0,160L48,144C96,128,192,96,288,90.7C384,85,480,107,576,122.7C672,139,768,149,864,144C960,139,1056,117,1152,106.7C1248,96,1344,96,1392,96L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
            ></path>
          </svg>
        </div>
      </div>

      {/* Car Types Section */}
      <div className="bg-white py-24">
        <div className="max-w-7xl mx-auto px-4">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-5xl font-bold text-gray-900 mb-16 text-center"
          >
            Research By Type
          </motion.h2>
          <CarTypeGrid />
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-xl font-bold mb-4">CarFinder</h3>
              <p className="text-gray-400">Find your perfect car with ease.</p>
              <div className="flex gap-4 mt-4">
                <a href="#" className="text-gray-400 hover:text-white transition-colors">
                  <Facebook size={20} />
                </a>
                <a href="#" className="text-gray-400 hover:text-white transition-colors">
                  <Twitter size={20} />
                </a>
                <a href="#" className="text-gray-400 hover:text-white transition-colors">
                  <Instagram size={20} />
                </a>
                <a href="#" className="text-gray-400 hover:text-white transition-colors">
                  <Linkedin size={20} />
                </a>
              </div>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
              <ul className="space-y-2">
                <li><Link to="/about" className="text-gray-400 hover:text-white transition-colors">About Us</Link></li>
                <li><Link to="/contact" className="text-gray-400 hover:text-white transition-colors">Contact</Link></li>
                <li><Link to="/terms" className="text-gray-400 hover:text-white transition-colors">Terms of Service</Link></li>
                <li><Link to="/privacy" className="text-gray-400 hover:text-white transition-colors">Privacy Policy</Link></li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-4">Car Types</h3>
              <ul className="space-y-2">
                <li><Link to="/type/suv" className="text-gray-400 hover:text-white transition-colors">SUVs</Link></li>
                <li><Link to="/type/sedan" className="text-gray-400 hover:text-white transition-colors">Sedans</Link></li>
                <li><Link to="/type/ev" className="text-gray-400 hover:text-white transition-colors">Electric Vehicles</Link></li>
                <li><Link to="/type/hybrid" className="text-gray-400 hover:text-white transition-colors">Hybrid Cars</Link></li>
              </ul>
            </div>
            
            <div>
              <h3 className="text-lg font-semibold mb-4">Contact Us</h3>
              <div className="space-y-2">
                <p className="flex items-center gap-2 text-gray-400">
                  <Mail size={16} />
                  info@carfinder.live
                </p>
                <p className="flex items-center gap-2 text-gray-400">
                  <Phone size={16} />
                  +20 1012217332
                </p>
              </div>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; {new Date().getFullYear()} CarFinder. All rights reserved.</p>
          </div>
        </div>
      </footer>

      <ChatBot />
      <Toaster position="top-right" expand={true} richColors />
    </div>
  );
};

export default HomePage;