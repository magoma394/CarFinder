import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import { carTypes } from '../data/cars';
import BackToHome from '../components/BackToHome';
import { useEffect, useState } from 'react';
import api, { Car } from '../services/api';
import { toast } from 'sonner';
import auth from '../services/auth'; // Ensure this is imported

const CarTypePage = () => {
  const { type } = useParams();
  const navigate = useNavigate();
  const carType = carTypes.find(ct => ct.type.toLowerCase() === type?.toLowerCase());
  const [cars, setCars] = useState<Car[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [condition, setCondition] = useState<'New' | 'Used'>('New');
  const [currentPhotoIndices, setCurrentPhotoIndices] = useState<Record<string, number>>({});
  const [savedCars, setSavedCars] = useState<Car[]>([]);
  const user = auth.getUser(); // Get the current user

  useEffect(() => {
    const loadCars = async () => {
      if (!type) return;
      
      try {
        setIsLoading(true);
        setError(null);
        const loadedCars = await api.getCarsByType(type);
        setCars(loadedCars || []);
        
        // Initialize photo indices for used cars
        const indices: Record<string, number> = {};
        loadedCars.forEach(car => {
          if (car.condition === 'Used' && car.photos?.length) {
            indices[car.id] = 0;
          }
        });
        setCurrentPhotoIndices(indices);

        // Load saved cars from localStorage
        const savedCarsData = localStorage.getItem('savedCars');
        if (savedCarsData) {
          setSavedCars(JSON.parse(savedCarsData));
        }
      } catch (error: any) {
        console.error('Error loading cars:', error);
        let errorMessage = 'Unable to load cars at this time. Please try again later.';
        
        if (error.response) {
          errorMessage = `Server error: ${error.response.status} - ${error.response.data?.message || 'Unknown error'}`;
          console.error('Error response:', error.response);
        } else if (error.request) {
          errorMessage = 'No response from server. Please check your connection and try again.';
          console.error('Error request:', error.request);
        } else {
          errorMessage = `Error: ${error.message || 'Unknown error occurred'}`;
        }
        
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    loadCars();
  }, [type]);

  const toggleFavorite = (car: Car) => {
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

  const handleCarClick = (carId: string) => {
    navigate(`/cars/${carId}`);
  };

  const nextPhoto = (e: React.MouseEvent, carId: string, photos: string[]) => {
    e.stopPropagation();
    setCurrentPhotoIndices(prev => ({
      ...prev,
      [carId]: (prev[carId] + 1) % photos.length
    }));
  };

  const prevPhoto = (e: React.MouseEvent, carId: string, photos: string[]) => {
    e.stopPropagation();
    setCurrentPhotoIndices(prev => ({
      ...prev,
      [carId]: (prev[carId] - 1 + photos.length) % photos.length
    }));
  };

  const filteredCars = cars.filter(car => car.condition === condition);

  if (!carType) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 text-red-600 mb-4">
            <AlertCircle size={24} />
            <h1 className="text-2xl font-bold">Car type not found</h1>
          </div>
          <p className="text-gray-600 mb-6">The requested car type does not exist.</p>
          <BackToHome />
        </div>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-gray-50"
    >
      <BackToHome />
      <motion.div 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-gradient-to-b from-blue-500 to-cyan-500 py-20"
      >
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center gap-8">
            <img
              src={carType.icon}
              alt={carType.type}
              className="w-32 h-32 object-contain"
            />
            <div>
              <h1 className="text-4xl font-bold text-white mb-4">{carType.type}</h1>
              <p className="text-xl text-white/90">{carType.longDescription}</p>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="max-w-6xl mx-auto px-4 py-16">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-3xl font-bold text-gray-900">Available {carType.type} Models</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setCondition('New')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                condition === 'New'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              New Cars
            </button>
            <button
              onClick={() => setCondition('Used')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                condition === 'Used'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Used Cars
            </button>
          </div>
        </div>
        
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading cars...</p>
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <div className="flex items-center justify-center gap-2 text-red-600 mb-4">
              <AlertCircle size={24} />
              <p className="text-lg font-medium">{error}</p>
            </div>
            <button 
              onClick={() => window.location.reload()} 
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : filteredCars.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg border border-gray-200">
            <p className="text-gray-600">No {condition.toLowerCase()} {carType.type} models are currently available.</p>
            <p className="text-sm text-gray-500 mt-2">Please check back later for updates.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredCars.map((car) => (
              <motion.div
                key={`${car.id}-${car.brand}-${car.name}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow cursor-pointer ${
                  condition === 'Used' ? 'border border-gray-200' : ''
                }`}
                onClick={() => handleCarClick(car.id)}
              >
                <div className="relative h-48 bg-gray-100">
                  {condition === 'Used' && car.photos ? (
                    <>
                      <img
                        src={car.photos[currentPhotoIndices[car.id]]}
                        alt={`${car.brand} ${car.name}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = 'https://via.placeholder.com/400x300?text=No+Image';
                        }}
                      />
                      {car.photos.length > 1 && (
                        <div className="absolute inset-0 flex items-center justify-between p-2">
                          <button
                            onClick={(e) => prevPhoto(e, car.id, car.photos!)}
                            className="p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
                          >
                            <ChevronLeft size={20} />
                          </button>
                          <button
                            onClick={(e) => nextPhoto(e, car.id, car.photos!)}
                            className="p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
                          >
                            <ChevronRight size={20} />
                          </button>
                        </div>
                      )}
                      <div className="absolute bottom-2 right-2 bg-black/50 text-white px-2 py-1 rounded-full text-sm">
                        {currentPhotoIndices[car.id] + 1} / {car.photos.length}
                      </div>
                    </>
                  ) : (
                    car.photoLink && (
                      <img
                        src={car.photoLink}
                        alt={`${car.brand} ${car.name}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = 'https://via.placeholder.com/400x300?text=No+Image';
                        }}
                      />
                    )
                  )}
                  {user?.role === 'buyer' && ( // Conditionally render the favorite icon
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(car);
                      }}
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
                  )}
                  {car.trending && (
                    <div className="absolute top-4 left-4">
                      <span className="px-3 py-1 bg-yellow-500 text-white rounded-full text-sm font-medium">
                        Trending
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xl font-bold text-gray-900">
                      {car.brand} {car.name}
                    </h3>
                    <span className={`px-2 py-1 rounded-full text-sm ${
                      condition === 'New'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {condition}
                    </span>
                  </div>
                  <p className="text-2xl font-bold text-blue-600 mb-4">
                    {car.officialPrice || car.price || 'Price on request'}
                  </p>
                  {condition === 'Used' && (
                    <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                      {car.km && (
                        <div className="bg-gray-50 p-2 rounded">
                          <span className="text-gray-600">Mileage:</span>
                          <p className="font-medium">{car.km} km</p>
                        </div>
                      )}
                      {car.year && (
                        <div className="bg-gray-50 p-2 rounded">
                          <span className="text-gray-600">Year:</span>
                          <p className="font-medium">{car.year}</p>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="space-y-2">
                    {car.engine && (
                      <p className="text-gray-600">
                        <span className="font-semibold">Engine:</span> {car.engine}
                      </p>
                    )}
                    {car.horsepower && (
                      <p className="text-gray-600">
                        <span className="font-semibold">Horsepower:</span> {car.horsepower}
                      </p>
                    )}
                    {car.fuelEfficiency && (
                      <p className="text-gray-600">
                        <span className="font-semibold">Fuel Economy:</span> {car.fuelEfficiency}
                      </p>
                    )}
                  </div>
                  {car.safetyFeatures && car.safetyFeatures.length > 0 && (
                    <div className="mt-4">
                      <h4 className="font-semibold text-gray-900 mb-2">Key Features:</h4>
                      <div className="flex flex-wrap gap-2">
                        {car.safetyFeatures.slice(0, 3).map((feature, featureIndex) => (
                          <span
                            key={`${car.id}-feature-${featureIndex}`}
                            className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
                          >
                            {feature}
                          </span>
                        ))}
                        {car.safetyFeatures.length > 3 && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                            +{car.safetyFeatures.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default CarTypePage;