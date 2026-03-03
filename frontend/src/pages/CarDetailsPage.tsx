import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ExternalLink, Calendar, Car as CarIcon, Gauge, Zap, Fuel, Ruler, Shield, Laptop, ChevronLeft, ChevronRight, AlertCircle, MapPin, Tag, Check, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import BackToHome from '../components/BackToHome';
import ChatBot from '../components/ChatBot';
import api, { Car } from '../services/api';

const CarDetailsPage = () => {
  const { id } = useParams();
  const [car, setCar] = useState<Car | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPhotoIndices, setCurrentPhotoIndices] = useState<{ [carId: string]: number }>({});
  const [showConditionAr, setShowConditionAr] = useState(false); 

  useEffect(() => {
    const loadCar = async () => {
      if (!id) return;
      
      try {
        const carData = await api.getCarById(id);
        setCar(carData);
      } catch (err) {
        console.error('Error loading car:', err);
        setError('Failed to load car details');
      } finally {
        setIsLoading(false);
      }
    };

    loadCar();
  }, [id]);

  const nextPhoto = (e: React.MouseEvent, carId: string, photos: string[]) => {
    e.stopPropagation();
    setCurrentPhotoIndices((prev) => ({
      ...prev,
      [carId]: (prev[carId] + 1) % photos.length,
    }));
  };

  const prevPhoto = (e: React.MouseEvent, carId: string, photos: string[]) => {
    e.stopPropagation();
    setCurrentPhotoIndices((prev) => ({
      ...prev,
      [carId]: (prev[carId] - 1 + photos.length) % photos.length,
    }));
  };

  const toggleCondition = () => {
    if (car?.condition_en && car?.condition_ar) {
      setShowConditionAr((prev) => !prev);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error || !car) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-lg w-full text-center">
          <div className="flex justify-center mb-6">
            <div className="bg-red-100 p-3 rounded-full">
              <AlertCircle className="w-12 h-12 text-red-600" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            {error || 'Car not found'}
          </h1>
          <p className="text-gray-600 mb-6">
            We couldn't find the car you're looking for. It may have been removed or the link is incorrect.
          </p>
          <BackToHome />
        </div>
      </div>
    );
  }

  const photos = car.photos || (car.photoLink ? [car.photoLink] : []);
  const currentPhotoIndex = currentPhotoIndices[car.id] || 0;
  const currentPhoto = photos[currentPhotoIndex];

  return (
    <div className="min-h-screen bg-gray-50">
      <BackToHome />
      
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-gradient-to-b from-blue-500 to-cyan-500 py-20"
      >
        <div className="max-w-6xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-xl overflow-hidden"
          >
            <div className="relative h-96 bg-gray-100">
              {currentPhoto && (
                <>
                  <img
                    src={currentPhoto}
                    alt={`${car.brand} ${car.name}`}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = 'https://via.placeholder.com/800x600?text=No+Image';
                    }}
                  />
                  {photos.length > 1 && (
                    <div className="absolute inset-0 flex items-center justify-between p-2">
                      <button
                        onClick={(e) => prevPhoto(e, car.id, photos)}
                        className="p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
                      >
                        <ChevronLeft size={20} />
                      </button>
                      <button
                        onClick={(e) => nextPhoto(e, car.id, photos)}
                        className="p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
                      >
                        <ChevronRight size={20} />
                      </button>
                    </div>
                  )}
                </>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
              <div className="absolute bottom-0 left-0 p-8 text-white">
                <div className="flex items-center gap-3 mb-2">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    car.condition === 'Used' ? 'bg-blue-500' : 'bg-green-500'
                  }`}>
                    {car.condition || 'New'}
                  </span>
                  {car.type && (
                    <span className="px-3 py-1 bg-gray-800/50 rounded-full text-sm">
                      {car.type}
                    </span>
                  )}
                  {car.trending && (
                    <span className="px-3 py-1 bg-yellow-500 rounded-full text-sm font-medium">
                      Trending
                    </span>
                  )}
                  {car.good_price && (
                    <span className="px-3 py-1 bg-green-500 rounded-full text-sm font-medium flex items-center gap-1">
                      <Check size={14} />
                      Good Price
                    </span>
                  )}
                </div>
                <h1 className="text-4xl font-bold mb-2">
                  {car.brand} {car.name}
                </h1>
                <p className="text-2xl font-semibold">
                  {car.officialPrice || car.price || 'Price on request'}
                </p>
                {car.condition_en && (
                  <p className="mt-2 text-white/90">
                    {car.condition_en}
                  </p>
                )}
              </div>
            </div>

            <div className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Specifications */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                    <CarIcon className="text-blue-600" />
                    Specifications
                  </h2>
                  <div className="space-y-4">
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="flex items-center gap-2 text-gray-600 mb-1">
                        <Calendar size={18} />
                        Year
                      </div>
                      <p className="text-lg font-semibold">{car.year}</p>
                    </div>
                    {car.engine && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 text-gray-600 mb-1">
                          <Zap size={18} />
                          Engine
                        </div>
                        <p className="text-lg font-semibold">{car.engine}</p>
                      </div>
                    )}
                    {car.horsepower && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 text-gray-600 mb-1">
                          <Gauge size={18} />
                          Horsepower
                        </div>
                        <p className="text-lg font-semibold">{car.horsepower}</p>
                      </div>
                    )}
                    {car.fuelEfficiency && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 text-gray-600 mb-1">
                          <Fuel size={18} />
                          Fuel Economy
                        </div>
                        <p className="text-lg font-semibold">{car.fuelEfficiency}</p>
                      </div>
                    )}
                    {car.dimensions && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 text-gray-600 mb-1">
                          <Ruler size={18} />
                          Dimensions
                        </div>
                        <div className="grid grid-cols-3 gap-2 mt-2">
                          {car.dimensions.length && (
                            <div>
                              <p className="text-sm text-gray-500">Length</p>
                              <p className="font-medium">{car.dimensions.length}</p>
                            </div>
                          )}
                          {car.dimensions.width && (
                            <div>
                              <p className="text-sm text-gray-500">Width</p>
                              <p className="font-medium">{car.dimensions.width}</p>
                            </div>
                          )}
                          {car.dimensions.height && (
                            <div>
                              <p className="text-sm text-gray-500">Height</p>
                              <p className="font-medium">{car.dimensions.height}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>

                {/* Features */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <div className="space-y-6">
                    {car.safetyFeatures && car.safetyFeatures.length > 0 && (
                      <div>
                        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                          <Shield className="text-blue-600" />
                          Safety Features
                        </h2>
                        <div className="flex flex-wrap gap-2">
                          {car.safetyFeatures.map((feature, index) => (
                            <motion.span
                              key={`${car.id}-safety-${index}`}
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ delay: index * 0.05 }}
                              className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm"
                            >
                              {feature}
                            </motion.span>
                          ))}
                        </div>
                      </div>
                    )}

                    {car.technology && car.technology.length > 0 && (
                      <div>
                        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                          <Laptop className="text-blue-600" />
                          Technology
                        </h2>
                        <div className="flex flex-wrap gap-2">
                          {car.technology.map((tech, index) => (
                            <motion.span
                              key={`${car.id}-tech-${index}`}
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ delay: index * 0.05 }}
                              className="px-3 py-1 bg-green-50 text-green-700 rounded-full text-sm"
                            >
                              {tech}
                            </motion.span>
                          ))}
                        </div>
                      </div>
                    )}

                    {car.priceChanges && Object.keys(car.priceChanges).length > 0 && (
                      <div>
                        <h2 className="text-2xl font-bold mb-4">Price History</h2>
                        <div className="space-y-2">
                          {Object.entries(car.priceChanges).map(([year, price], index) => (
                            <motion.div
                              key={`${car.id}-price-${year}`}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.1 }}
                              className="bg-gray-50 p-4 rounded-lg"
                            >
                              <p className="text-gray-600">{year}</p>
                              <p className="text-lg font-semibold">{price}</p>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              </div>

              {/* Additional Information for Used Cars */}
              {(car.km || car.condition_en || car.condition_ar) && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="mt-8 p-6 bg-gray-50 rounded-xl"
                >
                  <h2 className="text-2xl font-bold mb-4">Additional Information</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {(car.condition || car.condition_en || car.condition_ar) && (
                      <div
                        onClick={toggleCondition}
                        className={`cursor-pointer ${car.condition_en && car.condition_ar ? 'hover:bg-gray-100' : ''} p-2 rounded-lg transition-colors`}
                      >
                        <p className="text-gray-600">Condition</p>
                        <p className="text-lg font-semibold">
                          {showConditionAr ? (car.condition_ar || car.condition_en || car.condition) : (car.condition || car.condition_en || car.condition_ar)}
                        </p>
                      </div>
                    )}
                    {Object.entries(car).map(([key, value]) => {
                      if (
                        value === undefined ||
                        value === null ||
                        value === '' ||
                        typeof value === 'object' ||
                        key === 'id' ||
                        key === 'photos' ||
                        key === 'photoLink' ||
                        key === 'safetyFeatures' ||
                        key === 'technology' ||
                        key === 'priceChanges' ||
                        key === 'dimensions' ||
                        key === 'condition' ||
                        key === 'condition_en' ||
                        key === 'condition_ar'
                      ) {
                        return null;
                      }

                      const formattedKey = key
                        .replace(/([A-Z])/g, ' $1')
                        .replace(/^./, (str) => str.toUpperCase())
                        .trim();

                      const displayValue =
                        key === 'km' ? `${value} km` : typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value;

                      return (
                        <div key={key}>
                          <p className="text-gray-600">{formattedKey}</p>
                          <p className="text-lg font-semibold">{displayValue}</p>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        </div>
      </motion.div>

      <ChatBot />
    </div>
  );
};

export default CarDetailsPage;