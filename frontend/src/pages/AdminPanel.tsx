import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Filter,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
  AlertCircle,
  Loader2,
  Plus,
  Upload,
  ChevronDown,
  ChevronUp,
  Trash2,
} from "lucide-react";
import { toast, Toaster } from "sonner";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import BackToHome from "../components/BackToHome";
import api, { Car } from "../services/api";
import { carTypes } from "../data/cars";

interface Filters {
  brand: string;
  type: string;
  condition: string;
  priceRange: string;
  search: string;
}

interface UploadedCar {
  condition: 'New' | 'Used';
  brand: string;
  name: string;
  type?: string;
  body_type?: string;
  year: number;
  officialPrice?: string;
  price?: string;
  photoLink?: string;
  photos?: string[];
  engine?: string;
  horsepower?: string;
  transmission?: string;
  fuelEfficiency?: string;
  dimensions?: { length: string; width: string; height: string };
  safetyFeatures?: string[];
  technology?: string[];
  priceChanges?: Record<string, string>;
  trending?: boolean;
  km?: number;
  variant?: string;
  city?: string;
  color?: string;
  fuel?: string;
  condition_en?: string;
  condition_ar?: string;
  good_price?: boolean;
  features?: string[];
}

const ITEMS_PER_PAGE = 15;

const AdminPanel = () => {
  const [filters, setFilters] = useState<Filters>({
    brand: "",
    type: "",
    condition: "",
    priceRange: "",
    search: "",
  });

  const [cars, setCars] = useState<Car[]>([]);
  const [availableBrands, setAvailableBrands] = useState<string[]>([]);
  const [availableTypes, setAvailableTypes] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCars, setTotalCars] = useState(0);
  const [editingCar, setEditingCar] = useState<Car | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [carToDelete, setCarToDelete] = useState<Car | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newCar, setNewCar] = useState<Partial<Car>>({
    condition: 'New',
    type: 'SUV',
    brand: '',
    name: '',
    year: new Date().getFullYear(),
    photos: [],
  });
  const [uploadedCars, setUploadedCars] = useState<UploadedCar[]>([]);
  const [openSections, setOpenSections] = useState({
    general: true,
    specifications: true,
    photos: true,
    features: true,
  });

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const loadCars = async (showToast = false) => {
    setIsLoading(true);
    try {
      const allCars = await api.getAllCars();
      setCars(allCars);
      
      const brands = new Set<string>();
      const types = new Set<string>();
      allCars.forEach(car => {
        brands.add(car.brand);
        if (car.type || car.bodyType) types.add(car.type || car.bodyType || '');
      });
      
      setAvailableBrands(Array.from(brands).sort());
      setAvailableTypes(Array.from(types).sort());

      if (showToast) {
        toast.success("Data refreshed successfully");
      }
    } catch (error) {
      toast.error("Failed to load cars");
      console.error("Error loading cars:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (car: Car) => {
    setCarToDelete({ ...car });
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!carToDelete) return;

    setIsDeleting(true);
    try {
      if (carToDelete.condition === 'New') {
        await api.deleteCar('new', carToDelete.brand, carToDelete.id);
      } else {
        await api.deleteCar('used', carToDelete.brand, carToDelete.id);
      }
      
      const newCars = cars.filter((c) => c.id !== carToDelete.id);
      setCars(newCars);
      toast.success("Car deleted successfully");
    } catch (error) {
      toast.error("Failed to delete car");
      console.error("Error deleting car:", error);
    } finally {
      setIsDeleting(false);
      setIsDeleteModalOpen(false);
      setCarToDelete(null);
    }
  };

  const handleEdit = (car: Car) => {
    setEditingCar({ ...car });
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async (updatedCar: Car) => {
    if (!updatedCar) return;

    setIsSaving(true);
    try {
      const category = updatedCar.condition?.toLowerCase() === "new" ? "new" : "used";
      await api.updateCar(category, updatedCar.brand, updatedCar.id, updatedCar);
      
      const newCars = cars.map((car) =>
        car.id === updatedCar.id ? updatedCar : car
      );
      setCars(newCars);
      setIsEditModalOpen(false);
      setEditingCar(null);
      toast.success("Changes saved successfully");
    } catch (error) {
      toast.error("Failed to save changes");
      console.error("Error updating car:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddCar = async () => {
    if (!newCar.brand || !newCar.name || !newCar.year || (!newCar.officialPrice && !newCar.price)) {
      toast.error("Please fill in all required fields");
      return;
    }

    setIsSaving(true);
    try {
      if (newCar.condition === 'New') {
        await api.addNewCar(newCar.brand!, {
          name: newCar.name!,
          type: newCar.type!,
          year: newCar.year!,
          official_price: newCar.officialPrice || '',
          photo_link: newCar.photos?.[0] || '',
          engine: newCar.engine || '',
          horsepower: newCar.horsepower || '',
          transmission: newCar.transmission || '',
          fuel_efficiency: newCar.fuelEfficiency || '',
          dimensions: newCar.dimensions || { length: '', width: '', height: '' },
          safety_features: newCar.safetyFeatures || [],
          technology: newCar.technology || [],
          price_changes: {},
          trending: newCar.trending || false
        });
      } else {
        await api.addUsedCar(newCar.brand!, {
          name: newCar.name!,
          body_type: newCar.type!,
          year: newCar.year!,
          price: newCar.price || '',
          photos: newCar.photos || [],
          km: newCar.km || 0,
          variant: newCar.variant || '',
          city: newCar.city || '',
          color: newCar.color || '',
          transmission: newCar.transmission || '',
          features: [],
          condition_en: 'Good',
          condition_ar: 'جيدة',
          good_price: false
        });
      }

      toast.success("Car added successfully");
      setIsAddModalOpen(false);
      setNewCar({
        condition: 'New',
        type: 'SUV',
        brand: '',
        name: '',
        year: new Date().getFullYear(),
        photos: [],
      });
      loadCars();
    } catch (error) {
      toast.error("Failed to add car");
      console.error("Error adding car:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddUploadedCars = async () => {
    if (uploadedCars.length === 0) {
      toast.error("No cars to add");
      return;
    }

    setIsSaving(true);
    try {
      for (const car of uploadedCars) {
        if (!car.brand || !car.name) {
          toast.error(`Missing required fields for ${car.brand} ${car.name}`);
          continue;
        }

        if (car.condition === 'New') {
          await api.addNewCar(car.brand, {
            name: car.name,
            type: car.type || 'SUV',
            year: car.year,
            official_price: car.officialPrice || '',
            photo_link: car.photoLink || car.photos?.[0] || '',
            engine: car.engine || '',
            horsepower: car.horsepower || '',
            transmission: car.transmission || '',
            fuel_efficiency: car.fuelEfficiency || '',
            dimensions: car.dimensions || { length: '', width: '', height: '' },
            safety_features: car.safetyFeatures || [],
            technology: car.technology || [],
            price_changes: car.priceChanges || {},
            trending: car.trending || false
          });
        } else {
          await api.addUsedCar(car.brand, {
            name: car.name,
            body_type: car.body_type || car.type || 'SUV',
            year: car.year,
            price: car.price || '',
            photos: car.photos || (car.photoLink ? [car.photoLink] : []),
            km: car.km || 0,
            variant: car.variant || '',
            city: car.city || '',
            color: car.color || '',
            transmission: car.transmission || '',
            features: car.features || [],
            condition_en: car.condition_en || 'Good',
            condition_ar: car.condition_ar || 'جيدة',
            good_price: car.good_price || false
          });
        }
      }

      toast.success(`${uploadedCars.length} car(s) added successfully`);
      setIsAddModalOpen(false);
      setUploadedCars([]);
      loadCars();
    } catch (error) {
      toast.error("Failed to add cars");
      console.error("Error adding cars:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.json')) {
      toast.error("Please upload a JSON file");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        const newCars: UploadedCar[] = [];

        Object.values(json).forEach((brandData: any) => {
          if (brandData.models && Array.isArray(brandData.models)) {
            brandData.models.forEach((car: any) => {
              const uploadedCar: UploadedCar = {
                condition: car.condition || 'Used',
                brand: Object.keys(json)[0] || car.brand || '',
                name: car.name || '',
                type: car.type || car.body_type,
                body_type: car.body_type || car.type,
                year: car.year || new Date().getFullYear(),
                officialPrice: car.official_price || car.officialPrice,
                price: car.price,
                photoLink: car.photo_link || car.photoLink,
                photos: car.photos || (car.photo_link ? [car.photo_link] : []),
                engine: car.engine,
                horsepower: car.horsepower,
                transmission: car.transmission,
                fuelEfficiency: car.fuel_efficiency || car.fuelEfficiency,
                dimensions: car.dimensions,
                safetyFeatures: car.safety_features || car.safetyFeatures,
                technology: car.technology,
                priceChanges: car.price_changes || car.priceChanges,
                trending: car.trending || false,
                km: car.km,
                variant: car.variant,
                city: car.city,
                color: car.color,
                fuel: car.fuel,
                condition_en: car.condition_en,
                condition_ar: car.condition_ar,
                good_price: car.good_price,
                features: car.features,
              };
              newCars.push(uploadedCar);
            });
          }
        });

        setUploadedCars(newCars);
        toast.success(`${newCars.length} car(s) loaded from file`);
      } catch (error) {
        toast.error("Invalid JSON format");
        console.error("Error parsing JSON:", error);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleDeleteUploadedCar = (index: number) => {
    setUploadedCars(uploadedCars.filter((_, i) => i !== index));
    toast.success("Car removed from preview");
  };

  const addPhotoInput = () => {
    setNewCar({
      ...newCar,
      photos: [...(newCar.photos || []), ''],
    });
  };

  const updatePhotoInput = (index: number, value: string) => {
    const updatedPhotos = [...(newCar.photos || [])];
    updatedPhotos[index] = value;
    setNewCar({
      ...newCar,
      photos: updatedPhotos,
    });
  };

  const removePhotoInput = (index: number) => {
    setNewCar({
      ...newCar,
      photos: (newCar.photos || []).filter((_, i) => i !== index),
    });
  };

  useEffect(() => {
    if (isInitialLoad) {
      loadCars(false);
      setIsInitialLoad(false);
    }
  }, [isInitialLoad]);

  const filterCars = () => {
    return cars.filter((car) => {
      if (filters.brand && car.brand !== filters.brand) return false;
      if (filters.type && car.type !== filters.type) return false;
      if (filters.condition && car.condition !== filters.condition) return false;

      if (filters.priceRange) {
        const price = parseInt((car.price || car.officialPrice || "0").replace(/[^0-9]/g, "") || "0");
        const [min, max] = filters.priceRange.split("-").map((p) => parseInt(p));
        if (max) {
          if (price < min || price > max) return false;
        } else {
          if (price < min) return false;
        }
      }

      if (filters.search) {
        const searchTerm = filters.search.toLowerCase();
        return (
          car.brand.toLowerCase().includes(searchTerm) ||
          car.name.toLowerCase().includes(searchTerm) ||
          car.type?.toLowerCase().includes(searchTerm) ||
          (car.year?.toString() || "").includes(searchTerm) ||
          car.variant?.toLowerCase().includes(searchTerm) ||
          car.city?.toLowerCase().includes(searchTerm)
        );
      }

      return true;
    });
  };

  const filteredCars = filterCars();
  const totalPages = Math.ceil(filteredCars.length / ITEMS_PER_PAGE);
  const paginatedCars = filteredCars.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setTotalCars(filteredCars.length);
    setCurrentPage(1);
  }, [filters, cars]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" expand={true} richColors />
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
            className="bg-white rounded-2xl shadow-xl p-8"
          >
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  Admin Dashboard
                </h1>
                <p className="text-gray-600 mt-2">
                  {isLoading ? (
                    <Skeleton width={200} />
                  ) : (
                    `Showing ${paginatedCars.length} of ${totalCars} cars`
                  )}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                >
                  <Plus size={20} />
                  Add Car
                </button>
                <button
                  onClick={() => loadCars(true)}
                  className="flex items-center gap-2 text-blue-600 hover:text-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <Loader2 size={20} className="animate-spin" />
                  ) : (
                    <RefreshCw size={20} />
                  )}
                  Refresh Data
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-4">
                <Filter size={20} className="text-gray-500" />
                <h2 className="text-xl font-semibold">Filters</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Brand
                  </label>
                  <select
                    value={filters.brand}
                    onChange={(e) =>
                      setFilters({ ...filters, brand: e.target.value })
                    }
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={isLoading}
                  >
                    <option value="">All Brands</option>
                    {availableBrands.map((brand) => (
                      <option key={brand} value={brand}>
                        {brand}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type
                  </label>
                  <select
                    value={filters.type}
                    onChange={(e) =>
                      setFilters({ ...filters, type: e.target.value })
                    }
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={isLoading}
                  >
                    <option value="">All Types</option>
                    {carTypes.map((type) => (
                      <option key={type.type} value={type.type}>
                        {type.type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Condition
                  </label>
                  <select
                    value={filters.condition}
                    onChange={(e) =>
                      setFilters({ ...filters, condition: e.target.value })
                    }
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={isLoading}
                  >
                    <option value="">All Conditions</option>
                    <option value="New">New</option>
                    <option value="Used">Used</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Price Range
                  </label>
                  <select
                    value={filters.priceRange}
                    onChange={(e) =>
                      setFilters({ ...filters, priceRange: e.target.value })
                    }
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={isLoading}
                  >
                    <option value="">All Prices</option>
                    <option value="0-500000">Under 500,000 EGP</option>
                    <option value="500000-1000000">500,000 - 1,000,000 EGP</option>
                    <option value="1000000-2000000">1,000,000 - 2,000,000 EGP</option>
                    <option value="2000000">Over 2,000,000 EGP</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Search */}
            <div className="mb-8">
              <div className="relative">
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) =>
                    setFilters({ ...filters, search: e.target.value })
                  }
                  placeholder="Search cars..."
                  className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  disabled={isLoading}
                />
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  size={20}
                />
              </div>
            </div>

            {/* Car List */}
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Brand & Model
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Year
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Price
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {isLoading
                    ? Array.from({ length: 5 }).map((_, index) => (
                        <tr key={index}>
                          <td className="px-6 py-4">
                            <Skeleton height={40} />
                          </td>
                          <td className="px-6 py-4">
                            <Skeleton height={20} />
                          </td>
                          <td className="px-6 py-4">
                            <Skeleton height={20} />
                          </td>
                          <td className="px-6 py-4">
                            <Skeleton height={20} />
                          </td>
                          <td className="px-6 py-4">
                            <Skeleton height={20} />
                          </td>
                          <td className="px-6 py-4">
                            <Skeleton height={20} width={100} />
                          </td>
                        </tr>
                      ))
                    : paginatedCars.map((car) => (
                        <motion.tr
                          key={car.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className="hover:bg-gray-50 transition-colors"
                        >
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="h-10 w-10 flex-shrink-0">
                                <img
                                  className="h-10 w-10 rounded-full object-cover"
                                  src={
                                    car.photoLink ||
                                    car.photos?.[0] ||
                                    "https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?q=80&w=100"
                                  }
                                  alt={`${car.brand} ${car.name}`}
                                />
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900">
                                  {car.brand} {car.name}
                                  {car.variant && (
                                    <span className="ml-1 text-gray-500">
                                      ({car.variant})
                                    </span>
                                  )}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {car.year}
                                  {car.city && (
                                    <span className="ml-2 text-gray-400">
                                      • {car.city}
                                    </span>
                                  )}
                                  {car.km && (
                                    <span className="ml-2 text-gray-400">
                                      • {car.km.toLocaleString()} km
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                              {car.type || car.bodyType}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {car.year}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {car.officialPrice || car.price}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span
                              className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                car.condition === "New"
                                  ? "bg-green-100 text-green-800"
                                  : "bg-blue-100 text-blue-800"
                              }`}
                            >
                              {car.condition}
                            </span>
                            {car.trending && (
                              <span className="ml-2 px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                                Trending
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            {car.condition === "New" && (
                              <button
                                onClick={() => handleEdit(car)}
                                className="text-blue-600 hover:text-blue-900"
                              >
                                Edit
                              </button>
                            )}
                            <button
                              onClick={() => handleDelete(car)}
                              className={`ml-4 text-red-600 hover:text-red-900 ${
                                car.condition !== "New" ? "ml-0" : ""
                              }`}
                            >
                              Delete
                            </button>
                          </td>
                        </motion.tr>
                      ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {!isLoading && totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1} to{" "}
                  {Math.min(currentPage * ITEMS_PER_PAGE, totalCars)} of{" "}
                  {totalCars} cars
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className={`p-2 rounded-lg ${
                      currentPage === 1
                        ? "text-gray-400 cursor-not-allowed"
                        : "text-blue-600 hover:bg-blue-50"
                    }`}
                  >
                    <ChevronLeft size={20} />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (page) => (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        className={`px-3 py-1 rounded-lg ${
                          currentPage === page
                            ? "bg-blue-600 text-white"
                            : "text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        {page}
                      </button>
                    )
                  )}
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className={`p-2 rounded-lg ${
                      currentPage === totalPages
                        ? "text-gray-400 cursor-not-allowed"
                        : "text-blue-600 hover:bg-blue-50"
                    }`}
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </motion.div>

      {/* Add Car Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6 border-b sticky top-0 bg-white z-10">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold">Add New Car</h2>
                  <button
                    onClick={() => {
                      setIsAddModalOpen(false);
                      setUploadedCars([]);
                    }}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div className="p-6">
                {/* Manual Entry Form */}
                <h3 className="text-lg font-semibold mb-4">Manual Entry</h3>
                
                {/* General Section */}
                <div className="mb-6 border rounded-lg">
                  <button
                    onClick={() => toggleSection('general')}
                    className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <h4 className="text-md font-medium">General Information</h4>
                    {openSections.general ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </button>
                  {openSections.general && (
                    <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Condition *
                        </label>
                        <select
                          value={newCar.condition}
                          onChange={(e) =>
                            setNewCar({ ...newCar, condition: e.target.value as 'New' | 'Used', photos: [] })
                          }
                          className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                          disabled={isSaving}
                        >
                          <option value="New">New</option>
                          <option value="Used">Used</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Brand *
                        </label>
                        <input
                          type="text"
                          value={newCar.brand}
                          onChange={(e) =>
                            setNewCar({ ...newCar, brand: e.target.value })
                          }
                          className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                          placeholder="e.g., Toyota"
                          disabled={isSaving}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Model Name *
                        </label>
                        <input
                          type="text"
                          value={newCar.name}
                          onChange={(e) =>
                            setNewCar({ ...newCar, name: e.target.value })
                          }
                          className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                          placeholder="e.g., Corolla"
                          disabled={isSaving}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Type *
                        </label>
                        <select
                          value={newCar.type}
                          onChange={(e) =>
                            setNewCar({ ...newCar, type: e.target.value })
                          }
                          className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                          disabled={isSaving}
                        >
                          {carTypes.map((type) => (
                            <option key={type.type} value={type.type}>
                              {type.type}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Year *
                        </label>
                        <input
                          type="number"
                          value={newCar.year}
                          onChange={(e) =>
                            setNewCar({ ...newCar, year: parseInt(e.target.value) })
                          }
                          className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                          placeholder="e.g., 2023"
                          min={1900}
                          max={new Date().getFullYear() + 1}
                          disabled={isSaving}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          {newCar.condition === 'New' ? 'Official Price *' : 'Price *'}
                        </label>
                        <input
                          type="text"
                          value={newCar.condition === 'New' ? newCar.officialPrice : newCar.price}
                          onChange={(e) =>
                            setNewCar(
                              newCar.condition === 'New'
                                ? { ...newCar, officialPrice: e.target.value }
                                : { ...newCar, price: e.target.value }
                            )
                          }
                          className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                          placeholder="e.g., 1,000,000 EGP"
                          disabled={isSaving}
                        />
                      </div>
                      {newCar.condition === 'Used' && (
                        <>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Mileage (km)
                            </label>
                            <input
                              type="number"
                              value={newCar.km}
                              onChange={(e) =>
                                setNewCar({ ...newCar, km: parseInt(e.target.value) })
                              }
                              className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                              placeholder="e.g., 50000"
                              disabled={isSaving}
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              City
                            </label>
                            <input
                              type="text"
                              value={newCar.city}
                              onChange={(e) =>
                                setNewCar({ ...newCar, city: e.target.value })
                              }
                              className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                              placeholder="e.g., Cairo"
                              disabled={isSaving}
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Color
                            </label>
                            <input
                              type="text"
                              value={newCar.color}
                              onChange={(e) =>
                                setNewCar({ ...newCar, color: e.target.value })
                              }
                              className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                              placeholder="e.g., Black"
                              disabled={isSaving}
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Variant
                            </label>
                            <input
                              type="text"
                              value={newCar.variant}
                              onChange={(e) =>
                                setNewCar({ ...newCar, variant: e.target.value })
                              }
                              className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                              placeholder="e.g., Luxury"
                              disabled={isSaving}
                            />
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Specifications Section */}
                {newCar.condition === 'New' && (
                  <div className="mb-6 border rounded-lg">
                    <button
                      onClick={() => toggleSection('specifications')}
                      className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors"
                    >
                      <h4 className="text-md font-medium">Specifications</h4>
                      {openSections.specifications ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </button>
                    {openSections.specifications && (
                      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Engine
                          </label>
                          <input
                            type="text"
                            value={newCar.engine}
                            onChange={(e) =>
                              setNewCar({ ...newCar, engine: e.target.value })
                            }
                            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                            placeholder="e.g., 2.0L Inline-4"
                            disabled={isSaving}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Horsepower
                          </label>
                          <input
                            type="text"
                            value={newCar.horsepower}
                            onChange={(e) =>
                              setNewCar({ ...newCar, horsepower: e.target.value })
                            }
                            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                            placeholder="e.g., 150 hp"
                            disabled={isSaving}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Transmission
                          </label>
                          <input
                            type="text"
                            value={newCar.transmission}
                            onChange={(e) =>
                              setNewCar({ ...newCar, transmission: e.target.value })
                            }
                            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                            placeholder="e.g., 6-speed automatic"
                            disabled={isSaving}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Fuel Efficiency
                          </label>
                          <input
                            type="text"
                            value={newCar.fuelEfficiency}
                            onChange={(e) =>
                              setNewCar({ ...newCar, fuelEfficiency: e.target.value })
                            }
                            className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                            placeholder="e.g., 10 L/100km"
                            disabled={isSaving}
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Dimensions
                          </label>
                          <div className="grid grid-cols-3 gap-4">
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">
                                Length
                              </label>
                              <input
                                type="text"
                                value={newCar.dimensions?.length}
                                onChange={(e) =>
                                  setNewCar({
                                    ...newCar,
                                    dimensions: {
                                      ...newCar.dimensions,
                                      length: e.target.value,
                                    },
                                  })
                                }
                                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                                placeholder="e.g., 4500 mm"
                                disabled={isSaving}
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">
                                Width
                              </label>
                              <input
                                type="text"
                                value={newCar.dimensions?.width}
                                onChange={(e) =>
                                  setNewCar({
                                    ...newCar,
                                    dimensions: {
                                      ...newCar.dimensions,
                                      width: e.target.value,
                                    },
                                  })
                                }
                                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                                placeholder="e.g., 1850 mm"
                                disabled={isSaving}
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">
                                Height
                              </label>
                              <input
                                type="text"
                                value={newCar.dimensions?.height}
                                onChange={(e) =>
                                  setNewCar({
                                    ...newCar,
                                    dimensions: {
                                      ...newCar.dimensions,
                                      height: e.target.value,
                                    },
                                  })
                                }
                                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                                placeholder="e.g., 1650 mm"
                                disabled={isSaving}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Photos Section */}
                <div className="mb-6 border rounded-lg">
                  <button
                    onClick={() => toggleSection('photos')}
                    className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <h4 className="text-md font-medium">Photos</h4>
                    {openSections.photos ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </button>
                  {openSections.photos && (
                    <div className="p-4">
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Photo URLs
                        </label>
                        {(newCar.photos || []).map((photo, index) => (
                          <div key={index} className="flex items-center gap-2 mb-2">
                            <input
                              type="text"
                              value={photo}
                              onChange={(e) => updatePhotoInput(index, e.target.value)}
                              className="flex-1 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white transition-colors"
                              placeholder="e.g., https://example.com/photo.jpg"
                              disabled={isSaving}
                            />
                            <button
                              onClick={() => removePhotoInput(index)}
                              className="p-2 text-red-600 hover:text-red-800 disabled:opacity-50"
                              disabled={isSaving}
                            >
                              <Trash2 size={20} />
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={addPhotoInput}
                          className="mt-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2"
                          disabled={isSaving}
                        >
                          <Plus size={16} />
                          Add Photo URL
                        </button>
                      </div>
                      {(newCar.photos || []).length > 0 && (
                        <div className="mt-4">
                          <h5 className="text-sm font-medium text-gray-700 mb-2">Photo Previews</h5>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {(newCar.photos || []).map((photo, index) => (
                              photo && (
                                <div key={index} className="relative">
                                  <img
                                    src={photo}
                                    alt={`Preview ${index + 1}`}
                                    className="w-full h-24 object-cover rounded-lg"
                                    onError={(e) => {
                                      e.currentTarget.src = "https://via.placeholder.com/150?text=Invalid+URL";
                                    }}
                                  />
                                </div>
                              )
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Features Section */}
                <div className="mb-6 border rounded-lg">
                  <button
                    onClick={() => toggleSection('features')}
                    className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <h4 className="text-md font-medium">Features</h4>
                    {openSections.features ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </button>
                  {openSections.features && (
                    <div className="p-4">
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newCar.trending || false}
                          onChange={(e) =>
                            setNewCar({ ...newCar, trending: e.target.checked })
                          }
                          className="sr-only peer"
                          disabled={isSaving}
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                        <span className="ml-3 text-sm font-medium text-gray-900">
                          Mark as Trending
                        </span>
                      </label>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    onClick={handleAddCar}
                    disabled={isSaving}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                  >
                    {isSaving && <Loader2 size={16} className="animate-spin" />}
                    {isSaving ? "Adding..." : "Add Manual Car"}
                  </button>
                </div>

                {/* File Upload Section */}
                <div className="mt-8">
                  <h3 className="text-lg font-semibold mb-4">Upload JSON File</h3>
                  <div className="flex items-center gap-4">
                    <label className="cursor-pointer bg-gray-100 hover:bg-gray-200 px-4 py-2 rounded-lg flex items-center gap-2">
                      <Upload size={20} />
                      Upload JSON
                      <input
                        type="file"
                        accept=".json"
                        onChange={handleFileUpload}
                        className="hidden"
                        disabled={isSaving}
                      />
                    </label>
                    <p className="text-sm text-gray-500">
                      Upload a JSON file with car data
                    </p>
                  </div>
                </div>

                {/* Uploaded Cars Preview */}
                {uploadedCars.length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-lg font-semibold mb-4">
                      Uploaded Cars Preview ({uploadedCars.length})
                    </h3>
                    <div className="overflow-x-auto rounded-lg border border-gray-200">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50">
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Brand & Model
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Type
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Year
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Price
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Condition
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {uploadedCars.map((car, index) => (
                            <tr
                              key={index}
                              className="hover:bg-gray-50 transition-colors"
                            >
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center">
                                  <div className="h-10 w-10 flex-shrink-0">
                                    <img
                                      className="h-10 w-10 rounded-full object-cover"
                                      src={
                                        car.photoLink ||
                                        car.photos?.[0] ||
                                        "https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?q=80&w=100"
                                      }
                                      alt={`${car.brand} ${car.name}`}
                                    />
                                  </div>
                                  <div className="ml-4">
                                    <div className="text-sm font-medium text-gray-900">
                                      {car.brand} {car.name}
                                      {car.variant && (
                                        <span className="ml-1 text-gray-500">
                                          ({car.variant})
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-sm text-gray-500">
                                      {car.year}
                                      {car.city && (
                                        <span className="ml-2 text-gray-400">
                                          • {car.city}
                                        </span>
                                      )}
                                      {car.km && (
                                        <span className="ml-2 text-gray-400">
                                          • {car.km.toLocaleString()} km
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                                  {car.type || car.body_type}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {car.year}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {car.officialPrice || car.price}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span
                                  className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                    car.condition === "New"
                                      ? "bg-green-100 text-green-800"
                                      : "bg-blue-100 text-blue-800"
                                  }`}
                                >
                                  {car.condition}
                                </span>
                                {car.trending && (
                                  <span className="ml-2 px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                                    Trending
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                <button
                                  onClick={() => handleDeleteUploadedCar(index)}
                                  className="text-red-600 hover:text-red-900"
                                  disabled={isSaving}
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-4 flex justify-end">
                      <button
                        onClick={handleAddUploadedCars}
                        disabled={isSaving}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                      >
                        {isSaving && <Loader2 size={16} className="animate-spin" />}
                        {isSaving ? "Adding..." : "Add Uploaded Cars"}
                      </button>
                    </div>
                  </div>
                )}

                <div className="mt-8 flex justify-end gap-4">
                  <button
                    onClick={() => {
                      setIsAddModalOpen(false);
                      setUploadedCars([]);
                    }}
                    className="px-4 py-2 text-gray-600 hover:text-gray-800"
                    disabled={isSaving}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {isDeleteModalOpen && carToDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl shadow-xl max-w-md w-full p-6"
            >
              <div className="flex items-center gap-3 text-red-600 mb-4">
                <AlertCircle size={24} />
                <h2 className="text-xl font-bold">Confirm Deletion</h2>
              </div>

              <p className="text-gray-600 mb-6">
                Are you sure you want to delete {carToDelete.brand}{" "}
                {carToDelete.name}? This action cannot be undone.
              </p>

              <div className="flex items-center gap-3">
                <img
                  src={
                    carToDelete.photoLink ||
                    carToDelete.photos?.[0] ||
                    "https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?q=80&w=100"
                  }
                  alt={`${carToDelete.brand} ${carToDelete.name}`}
                  className="w-20 h-20 rounded-lg object-cover"
                />
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {carToDelete.brand} {carToDelete.name}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {carToDelete.year} • {carToDelete.condition}
                  </p>
                  <p className="text-sm font-medium text-gray-900 mt-1">
                    {carToDelete.officialPrice || carToDelete.price}
                  </p>
                </div>
              </div>

              <div className="mt-8 flex justify-end gap-4">
                <button
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-50"
                  disabled={isDeleting}
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  disabled={isDeleting}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {isDeleting && <Loader2 size={16} className="animate-spin" />}
                  {isDeleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Modal */}
      <AnimatePresence>
        {isEditModalOpen && editingCar && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6 border-b sticky top-0 bg-white z-10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={
                        editingCar.photoLink ||
                        editingCar.photos?.[0] ||
                        "https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?q=80&w=100"
                      }
                      alt={`${editingCar.brand} ${editingCar.name}`}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    <div>
                      <h2 className="text-2xl font-bold">Edit Car Details</h2>
                      <p className="text-gray-500">
                        {editingCar.brand} {editingCar.name}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsEditModalOpen(false)}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                    disabled={isSaving}
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Brand
                    </label>
                    <input
                      type="text"
                      value={editingCar.brand}
                      onChange={(e) =>
                        setEditingCar({ ...editingCar, brand: e.target.value })
                      }
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={isSaving}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Model
                    </label>
                    <input
                      type="text"
                      value={editingCar.name}
                      onChange={(e) =>
                        setEditingCar({ ...editingCar, name: e.target.value })
                      }
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={isSaving}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Type
                    </label>
                    <select
                      value={editingCar.type || editingCar.bodyType || ""}
                      onChange={(e) =>
                        setEditingCar({
                          ...editingCar,
                          type: e.target.value,
                          bodyType: e.target.value,
                        })
                      }
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={isSaving}
                    >
                      {carTypes.map((type) => (
                        <option key={type.type} value={type.type}>
                          {type.type}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Year
                    </label>
                    <input
                      type="number"
                      value={editingCar.year}
                      onChange={(e) =>
                        setEditingCar({
                          ...editingCar,
                          year: parseInt(e.target.value),
                        })
                      }
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={isSaving}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Price
                    </label>
                    <input
                      type="text"
                      value={editingCar.officialPrice || editingCar.price || ""}
                      onChange={(e) =>
                        setEditingCar(
                          editingCar.condition === "New"
                            ? { ...editingCar, officialPrice: e.target.value }
                            : { ...editingCar, price: e.target.value }
                        )
                      }
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={isSaving}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Engine
                    </label>
                    <input
                      type="text"
                      value={editingCar.engine || ""}
                      onChange={(e) =>
                        setEditingCar({ ...editingCar, engine: e.target.value })
                      }
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={isSaving}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Horsepower
                    </label>
                    <input
                      type="text"
                      value={editingCar.horsepower || ""}
                      onChange={(e) =>
                        setEditingCar({
                          ...editingCar,
                          horsepower: e.target.value,
                        })
                      }
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={isSaving}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Transmission
                    </label>
                    <input
                      type="text"
                      value={editingCar.transmission || ""}
                      onChange={(e) =>
                        setEditingCar({
                          ...editingCar,
                          transmission: e.target.value,
                        })
                      }
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={isSaving}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Fuel Efficiency
                    </label>
                    <input
                      type="text"
                      value={editingCar.fuelEfficiency || ""}
                      onChange={(e) =>
                        setEditingCar({
                          ...editingCar,
                          fuelEfficiency: e.target.value,
                        })
                      }
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={isSaving}
                    />
                  </div>

                  {editingCar.condition === "Used" && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Mileage (km)
                        </label>
                        <input
                          type="number"
                          value={editingCar.km || 0}
                          onChange={(e) =>
                            setEditingCar({
                              ...editingCar,
                              km: parseInt(e.target.value),
                            })
                          }
                          className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          disabled={isSaving}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          City
                        </label>
                        <input
                          type="text"
                          value={editingCar.city || ""}
                          onChange={(e) =>
                            setEditingCar({
                              ...editingCar,
                              city: e.target.value,
                            })
                          }
                          className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          disabled={isSaving}
                        />
                      </div>
                    </>
                  )}

                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Photo URL
                    </label>
                    <input
                      type="text"
                      value={editingCar.photoLink || editingCar.photos?.[0] || ""}
                      onChange={(e) =>
                        setEditingCar(
                          editingCar.condition === "New"
                            ? {
                                ...editingCar,
                                photoLink: e.target.value,
                              }
                            : {
                                ...editingCar,
                                photos: [e.target.value],
                              }
                        )
                      }
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      disabled={isSaving}
                    />
                  </div>

                  {editingCar.dimensions && (
                    <div className="col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Dimensions
                      </label>
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">
                            Length
                          </label>
                          <input
                            type="text"
                            value={editingCar.dimensions.length}
                            onChange={(e) =>
                              setEditingCar({
                                ...editingCar,
                                dimensions: {
                                  length: e.target.value,
                                  width: editingCar.dimensions?.width || '',
                                  height: editingCar.dimensions?.height || '',
                                },
                              })
                            }
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            disabled={isSaving}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">
                            Width
                          </label>
                          <input
                            type="text"
                            value={editingCar.dimensions.width}
                            onChange={(e) =>
                              setEditingCar({
                                ...editingCar,
                                dimensions: {
                                  length: e.target.value,
                                  width: editingCar.dimensions?.width || '',
                                  height: editingCar.dimensions?.height || '',
                                },
                              })
                            }
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            disabled={isSaving}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">
                            Height
                          </label>
                          <input
                            type="text"
                            value={editingCar.dimensions.height}
                            onChange={(e) =>
                              setEditingCar({
                                ...editingCar,
                                dimensions: {
                                  length: e.target.value,
                                  width: editingCar.dimensions?.width || '',
                                  height: editingCar.dimensions?.height || '',
                                },
                              })
                            }
                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            disabled={isSaving}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="col-span-2">
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingCar.trending || false}
                        onChange={(e) =>
                          setEditingCar({
                            ...editingCar,
                            trending: e.target.checked,
                          })
                        }
                        className="sr-only peer"
                        disabled={isSaving}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                      <span className="ms-3 text-sm font-medium text-gray-900">
                        Trending
                      </span>
                    </label>
                  </div>
                </div>

                <div className="mt-8 flex justify-end gap-4">
                  <button
                    onClick={() => setIsEditModalOpen(false)}
                    className="px-4 py-2 text-gray-600 hover:text-gray-800"
                    disabled={isSaving}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleSaveEdit(editingCar)}
                    disabled={isSaving}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                  >
                    {isSaving && <Loader2 size={16} className="animate-spin" />}
                    {isSaving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminPanel;