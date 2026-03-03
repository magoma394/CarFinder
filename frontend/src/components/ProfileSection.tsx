import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, Phone, Mail, Building2, MapPin, Loader2, Camera, X } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { User as UserType } from '../services/auth';

const DEFAULT_AVATAR = ' https://media.npr.org/assets/img/2022/08/26/car-dealership-3250008_1920-d64e7869932961f793107c6110fd6623dbd0cf18.jpg';

interface ProfileSectionProps {
  user: UserType | null;
  onUpdateUser: (user: UserType) => void;
}

const ProfileSection = ({ user, onUpdateUser }: ProfileSectionProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [profileData, setProfileData] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    address: '',
    company_name: user?.company_name || '',
    business_address: user?.business_address || '',
    avatar: DEFAULT_AVATAR
  });

  const getAvatarByRole = (role: string | undefined): string => {
    switch (role) {
      case 'buyer':
        return 'https://images.pexels.com/photos/771742/pexels-photo-771742.jpeg'; 
      case 'dealer':
        return 'https://di-uploads-pod12.dealerinspire.com/schaumburgtoyotaspanishtoggle/uploads/2017/10/schaumburg_toyota_dealership_storefront.png';
      default:
        return DEFAULT_AVATAR;
    }
  };
 
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        setIsLoading(true);
        const response = await axios.get('/api/users/me', {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        });

        const userData = response.data;
        setProfileData(prev => ({
          ...prev,
          ...userData,
          address: userData.buyer_details?.address || '',
          avatar: getAvatarByRole(userData.role) // Set avatar based on role
        }));
      } catch (error) {
        console.error('Error fetching user profile:', error);
        toast.error('Failed to load profile data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserProfile();
  }, []);

  const handleSave = async () => {
    try {
      setIsLoading(true);
      const updateData = {
        first_name: profileData.first_name,
        last_name: profileData.last_name,
        phone: profileData.phone,
        ...(user?.role === 'buyer' && {
          buyer_details: {
            address: profileData.address
          }
        }),
        ...(user?.role === 'dealer' && {
          company_name: profileData.company_name,
          business_address: profileData.business_address
        })
      };

      await axios.put('/api/users/me', updateData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });

      const updatedUser = {
        ...user!,
        ...updateData
      };
      onUpdateUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
      
      setIsEditing(false);
      toast.success('Profile updated successfully');
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading && !isEditing) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl shadow-lg p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Profile Information</h2>
        {!isEditing ? (
          <button
            onClick={() => setIsEditing(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Edit Profile
          </button>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isLoading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <div className="relative w-32 h-32 mx-auto mb-6">
            <img
              src={profileData.avatar}
              alt="Profile"
              className="w-full h-full rounded-full object-cover"
            />
            {isEditing && (
              <button
                className="absolute bottom-0 right-0 p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors"
                onClick={() => toast.info('Avatar upload functionality coming soon!')}
              >
                <Camera size={20} />
              </button>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                <Mail className="text-gray-400" size={20} />
                <span className="text-gray-600">{profileData.email}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                First Name
              </label>
              {isEditing ? (
                <input
                  type="text"
                  value={profileData.first_name}
                  onChange={(e) => setProfileData({ ...profileData, first_name: e.target.value })}
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              ) : (
                <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                  <User className="text-gray-400" size={20} />
                  <span className="text-gray-600">{profileData.first_name || 'Not set'}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Last Name
              </label>
              {isEditing ? (
                <input
                  type="text"
                  value={profileData.last_name}
                  onChange={(e) => setProfileData({ ...profileData, last_name: e.target.value })}
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              ) : (
                <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                  <User className="text-gray-400" size={20} />
                  <span className="text-gray-600">{profileData.last_name || 'Not set'}</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number
              </label>
              {isEditing ? (
                <input
                  type="tel"
                  value={profileData.phone}
                  onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              ) : (
                <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                  <Phone className="text-gray-400" size={20} />
                  <span className="text-gray-600">{profileData.phone || 'Not set'}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {user?.role === 'buyer' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Address
              </label>
              {isEditing ? (
                <textarea
                  value={profileData.address}
                  onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                />
              ) : (
                <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                  <MapPin className="text-gray-400" size={20} />
                  <span className="text-gray-600">{profileData.address || 'Not set'}</span>
                </div>
              )}
            </div>
          )}

          {user?.role === 'dealer' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Company Name
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    value={profileData.company_name}
                    onChange={(e) => setProfileData({ ...profileData, company_name: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                ) : (
                  <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                    <Building2 className="text-gray-400" size={20} />
                    <span className="text-gray-600">{profileData.company_name || 'Not set'}</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Business Address
                </label>
                {isEditing ? (
                  <textarea
                    value={profileData.business_address}
                    onChange={(e) => setProfileData({ ...profileData, business_address: e.target.value })}
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={3}
                  />
                ) : (
                  <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                    <MapPin className="text-gray-400" size={20} />
                    <span className="text-gray-600">{profileData.business_address || 'Not set'}</span>
                  </div>
                )}
              </div>
            </>
          )}

          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <h3 className="font-medium text-blue-900 mb-2">Account Status</h3>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${user?.role? 'bg-green-500' : 'bg-yellow-500'}`} />
              <span className="text-sm text-gray-600">
                {user?.role || 'No role assigned'}
                </span>
            </div>
            <p className="text-sm text-gray-500 mt-2">
              Member since {new Date(user?.updated_at || '2025-04-24T00:57:49.746Z').toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ProfileSection;