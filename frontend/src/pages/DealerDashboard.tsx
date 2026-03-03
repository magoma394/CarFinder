import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import BackToHome from '../components/BackToHome';
import { User as UserType } from '../services/auth';
import ProfileSection from '../components/ProfileSection';

const DealerDashboard = () => {
  const [user, setUser] = useState<UserType | null>(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  }, []);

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
            
            {/* Add your dealer-specific features here */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="p-6 bg-blue-50 rounded-xl">
                <h2 className="text-xl font-semibold mb-2">Inventory</h2>
                <p className="text-gray-600">Manage your dealership inventory</p>
              </div>
              
              <div className="p-6 bg-green-50 rounded-xl">
                <h2 className="text-xl font-semibold mb-2">Sales</h2>
                <p className="text-gray-600">Track your sales performance</p>
              </div>
              
              <div className="p-6 bg-purple-50 rounded-xl">
                <h2 className="text-xl font-semibold mb-2">Customer Leads</h2>
                <p className="text-gray-600">Manage customer inquiries</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default DealerDashboard;