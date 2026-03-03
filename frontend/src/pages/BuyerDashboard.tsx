import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Settings, Car, AlertCircle, ChevronRight, Edit, Camera, X, Info } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import BackToHome from '../components/BackToHome';
import { User as UserType } from '../services/auth';
import { Car as CarType } from '../services/api';
import { toast } from 'sonner';
import api from '../services/api';
import ProfileSection from '../components/ProfileSection';

const BuyerDashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserType | null>(null);
  const [savedCars, setSavedCars] = useState<CarType[]>([]);
  const [carStats, setCarStats] = useState({
    totalCars: 0,
    newCars: 0,
    usedCars: 0,
    averagePrice: 0,
    popularBrands: [] as string[]
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setIsLoading(true);
        const userData = localStorage.getItem('user');
        if (userData) {
          const parsedUser = JSON.parse(userData);
          setUser(parsedUser);
        }

        // Load saved cars from localStorage
        const savedCarsData = localStorage.getItem('savedCars');
        if (savedCarsData) {
          setSavedCars(JSON.parse(savedCarsData));
        }

        // Load car statistics
        const allCars = await api.getAllCars();
        const stats = {
          totalCars: allCars.length,
          newCars: allCars.filter(car => car.condition === 'New').length,
          usedCars: allCars.filter(car => car.condition === 'Used').length,
          averagePrice: calculateAveragePrice(allCars),
          popularBrands: getPopularBrands(allCars)
        };
        setCarStats(stats);
      } catch (err) {
        setError('Failed to load dashboard data');
        console.error('Dashboard error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const calculateAveragePrice = (cars: CarType[]) => {
    const prices = cars
      .map(car => {
        const price = car.price || car.officialPrice || '0';
        return parseFloat(price.replace(/[^0-9.]/g, ''));
      })
      .filter(price => !isNaN(price) && price > 0);

    return prices.length > 0
      ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length)
      : 0;
  };

  const getPopularBrands = (cars: CarType[]) => {
    const brandCount = cars.reduce((acc, car) => {
      acc[car.brand] = (acc[car.brand] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(brandCount)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([brand]) => brand);
  };

  const toggleFavorite = (car: CarType) => {
    const isSaved = savedCars.some(savedCar => savedCar.id === car.id);
    let updatedSavedCars;

    if (isSaved) {
      updatedSavedCars = savedCars.filter(savedCar => savedCar.id !== car.id);
      toast.success('Removed from favorites');
    } else {
      updatedSavedCars = [...savedCars, car];
      toast.success('Added to favorites');
    }

    setSavedCars(updatedSavedCars);
    localStorage.setItem('savedCars', JSON.stringify(updatedSavedCars));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-lg w-full text-center">
          <div className="flex justify-center mb-6">
            <div className="bg-red-100 p-3 rounded-full">
              <AlertCircle className="w-12 h-12 text-red-600" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Error</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <BackToHome />
      <div className="bg-gradient-to-b from-blue-500 to-cyan-500 py-20">
        <div className="max-w-6xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-xl p-8 space-y-8"
          >
            <ProfileSection user={user} onUpdateUser={setUser} />

            {/* Car Statistics */}
            <div className="mb-8">
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Info className="text-blue-500" />
                Car Market Overview
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-blue-50 p-4 rounded-xl">
                  <h3 className="text-sm text-gray-600 mb-1">Total Cars</h3>
                  <p className="text-2xl font-bold text-blue-600">{carStats.totalCars}</p>
                </div>
                <div className="bg-green-50 p-4 rounded-xl">
                  <h3 className="text-sm text-gray-600 mb-1">New Cars</h3>
                  <p className="text-2xl font-bold text-green-600">{carStats.newCars}</p>
                </div>
                <div className="bg-purple-50 p-4 rounded-xl">
                  <h3 className="text-sm text-gray-600 mb-1">Used Cars</h3>
                  <p className="text-2xl font-bold text-purple-600">{carStats.usedCars}</p>
                </div>
                <div className="bg-orange-50 p-4 rounded-xl">
                  <h3 className="text-sm text-gray-600 mb-1">Average Price</h3>
                  <p className="text-2xl font-bold text-orange-600">
                    {carStats.averagePrice.toLocaleString()} EGP
                  </p>
                </div>
              </div>
              <div className="mt-4 bg-gray-50 p-4 rounded-xl">
                <h3 className="text-sm text-gray-600 mb-2">Popular Brands</h3>
                <div className="flex flex-wrap gap-2">
                  {carStats.popularBrands.map((brand) => (
                    <span
                      key={brand}
                      className="px-3 py-1 bg-white rounded-full text-sm text-gray-700"
                    >
                      {brand}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Favorites Section */}
            <div>
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Heart className="text-red-500" />
                Favorite Cars
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedCars.map((car) => (
                  <div
                    key={car.id}
                    className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
                  >
                    <div className="relative h-48">
                      <img
                        src={car.photoLink}
                        alt={`${car.brand} ${car.name}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = 'https://via.placeholder.com/400x300?text=No+Image';
                        }}
                      />
                      <button
                        onClick={() => toggleFavorite(car)}
                        className="absolute top-2 right-2 p-2 bg-white rounded-full shadow-md hover:bg-gray-100"
                      >
                        <Heart
                          className={`w-5 h-5 ${
                            savedCars.some(saved => saved.id === car.id)
                              ? 'text-red-500 fill-current'
                              : 'text-gray-400'
                          }`}
                        />
                      </button>
                    </div>
                    <div className="p-4">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {car.brand} {car.name}
                      </h3>
                      <p className="text-blue-600 font-medium">
                        {car.price || car.officialPrice}
                      </p>
                      <button
                        onClick={() => navigate(`/cars/${car.id}`)}
                        className="mt-2 text-sm text-blue-600 flex items-center gap-1 hover:text-blue-700"
                      >
                        View Details
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                ))}
                {savedCars.length === 0 && (
                  <div className="col-span-full text-center py-8 bg-gray-50 rounded-lg">
                    <Heart className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-600">No favorite cars yet</p>
                    <Link
                      to="/"
                      className="mt-4 inline-block text-blue-600 hover:text-blue-700"
                    >
                      Browse Cars
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default BuyerDashboard;