import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { carTypes } from '../data/cars';

const CarTypeGrid = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 max-w-7xl mx-auto px-4">
      {carTypes.map((carType, index) => (
        <Link to={`/type/${carType.type.toLowerCase()}`} key={carType.type}>
          <motion.div
            className="flex flex-col items-center p-8 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all cursor-pointer group relative overflow-hidden"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            
            <motion.div
              className="relative w-40 h-40 mb-6"
              whileHover={{ rotate: 5 }}
            >
              <img
                src={carType.icon}
                alt={carType.type}
                className="w-full h-full object-contain transition-transform group-hover:scale-110"
              />
            </motion.div>

            <h3 className="text-2xl font-bold text-gray-800 mb-3 group-hover:text-blue-600 transition-colors">
              {carType.type}
            </h3>
            
            <p className="text-gray-600 text-center text-sm leading-relaxed">
              {carType.description}
            </p>

            <div className="mt-4 w-12 h-1 bg-blue-500 rounded-full transform origin-left scale-x-0 group-hover:scale-x-100 transition-transform" />
          </motion.div>
        </Link>
      ))}
    </div>
  );
};

export default CarTypeGrid;