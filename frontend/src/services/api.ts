import axios from 'axios';

const API_BASE_URL = import.meta.env.DEV ? '/api' : 'http://localhost:8080/api';

// Add auth header interceptor
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface Car {
  id: string;
  name: string;
  brand: string;
  type?: string;
  bodyType?: string;
  year: number;
  price?: string;
  officialPrice?: string;
  photoLink?: string;
  photos?: string[];
  condition?: string;
  condition_en?: string;
  condition_ar?: string;
  good_price?: boolean;
  trending?: boolean;
  km?: number;
  variant?: string;
  city?: string;
  color?: string;
  engine?: string;
  horsepower?: string;
  transmission?: string;
  fuelEfficiency?: string;
  dimensions?: {
    length: string;
    width: string;
    height: string;
  };
  safetyFeatures?: string[];
  technology?: string[];
  priceChanges?: Record<string, string>;
}

export interface SearchParams {
  query?: string;
  brand?: string;
  type?: string;
  condition?: string;
  minPrice?: number;
  maxPrice?: number;
}

const transformCarData = (car: any): Car => {
  const currentYear = new Date().getFullYear();
  const DEFAULT_CAR_IMAGE = 'https://images.cars.com/cldstatic/wp-content/uploads/img1591095743-1552077230096.jpg';
  
  return {
    ...car,
    year: car.year && car.year > 0 ? car.year : currentYear,
    type: car.type || car.body_type,
    photoLink: car.photo_link || car.photos?.[0] || DEFAULT_CAR_IMAGE,
    officialPrice: car.official_price || car.price,
    safetyFeatures: car.safety_features,
    priceChanges: car.price_changes,
    condition_en: car.condition_en,
    condition_ar: car.condition_ar,
    good_price: car.good_price
  };
};

const api = {
  getAllCars: async (): Promise<Car[]> => {
    try {
      const response = await axios.get(`${API_BASE_URL}/cars`);
      return response.data.map(transformCarData);
    } catch (error) {
      console.error('Failed to fetch cars:', error);
      throw error;
    }
  },

  getCarById: async (id: string): Promise<Car> => {
    try {
      const response = await axios.get(`${API_BASE_URL}/cars/${id}`);
      return transformCarData(response.data);
    } catch (error) {
      console.error(`Failed to fetch car ${id}:`, error);
      throw error;
    }
  },

  searchCars: async (params: SearchParams): Promise<Car[]> => {
    try {
      const backendParams = {
        search: params.query,
        brand: params.brand,
        type: params.type,
        condition: params.condition,
        min_price: params.minPrice,
        max_price: params.maxPrice,
      };
      const response = await axios.get(`${API_BASE_URL}/cars/search`, { params: backendParams });
      if (!Array.isArray(response.data)) {
        throw new Error('Invalid response from search endpoint');
      }
      return response.data.map(transformCarData);
    } catch (error) {
      console.warn('Backend search failed, falling back to client-side search:', error);
      // Fallback to client-side search
      const allCars = await api.getAllCars();
      return allCars.filter((car) => {
        const query = params.query?.toLowerCase() || '';
        if (query && !(
          car.brand.toLowerCase().includes(query) ||
          car.name.toLowerCase().includes(query) ||
          car.type?.toLowerCase().includes(query) ||
          car.year.toString().includes(query)
        )) return false;

        if (params.brand && car.brand !== params.brand) return false;
        if (params.type && car.type !== params.type) return false;
        if (params.condition && car.condition !== params.condition) return false;

        if (params.minPrice || params.maxPrice) {
          const price = parseFloat((car.price || car.officialPrice || '0').replace(/[^0-9.]/g, '') || '0');
          if (params.minPrice && price < params.minPrice) return false;
          if (params.maxPrice && price > params.maxPrice) return false;
        }

        return true;
      });
    }
  },

  getCarsByType: async (type: string): Promise<Car[]> => {
    try {
      const response = await axios.get(`${API_BASE_URL}/cars/type/${type}`);
      return response.data.map(transformCarData);
    } catch (error) {
      console.error(`Failed to fetch cars of type ${type}:`, error);
      throw error;
    }
  },

  getTrendingCars: async (): Promise<Car[]> => {
    try {
      const response = await axios.get(`${API_BASE_URL}/cars/trending`);
      return response.data.map(transformCarData);
    } catch (error) {
      console.error('Failed to fetch trending cars:', error);
      throw error;
    }
  },

  addNewCar: async (brand: string, carData: Partial<Car>): Promise<void> => {
    try {
      await axios.post(`${API_BASE_URL}/cars/new/${brand}`, carData);
    } catch (error) {
      console.error('Failed to add new car:', error);
      throw error;
    }
  },

  addUsedCar: async (brand: string, carData: Partial<Car>): Promise<void> => {
    try {
      await axios.post(`${API_BASE_URL}/cars/used/${brand}`, carData);
    } catch (error) {
      console.error('Failed to add used car:', error);
      throw error;
    }
  },

  updateCar: async (category: string, brand: string, id: string, carData: Partial<Car>): Promise<void> => {
    try {
      await axios.put(`${API_BASE_URL}/cars/${category}/${brand}/${id}`, carData);
    } catch (error) {
      console.error('Failed to update car:', error);
      throw error;
    }
  },

  deleteCar: async (category: string, brand: string, id: string): Promise<void> => {
    try {
      await axios.delete(`${API_BASE_URL}/cars/${category}/${brand}/${id}`);
    } catch (error) {
      console.error('Failed to delete car:', error);
      throw error;
    }
  },

  addCarPhoto: async (category: string, brand: string, id: string, photoUrl: string): Promise<void> => {
    try {
      await axios.post(`${API_BASE_URL}/cars/${category}/${brand}/${id}/photos`, {
        photo_url: photoUrl
      });
    } catch (error) {
      console.error('Failed to add car photo:', error);
      throw error;
    }
  }
};

export default api;