import { motion } from 'framer-motion';
import { Shield } from 'lucide-react';
import BackToHome from '../components/BackToHome';

const TermsPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-500 to-cyan-500">
      <BackToHome />
      
      <div className="max-w-4xl mx-auto px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-xl p-8"
        >
          <div className="flex items-center gap-4 mb-8">
            <Shield className="w-10 h-10 text-blue-600" />
            <h1 className="text-4xl font-bold text-gray-900">Terms of Service</h1>
          </div>

          <div className="prose prose-lg max-w-none">
            <p className="text-gray-600 mb-6">
              Welcome to CarFinder. By accessing our website, you agree to these terms of service.
              Please read them carefully before using our platform.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">1. Acceptance of Terms</h2>
            <p className="text-gray-600 mb-6">
              By accessing and using this website, you accept and agree to be bound by the terms
              and provision of this agreement.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">2. User Accounts</h2>
            <p className="text-gray-600 mb-6">
              To access certain features of the platform, you must register for an account.
              You agree to provide accurate information and keep it updated.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">3. Listing Rules</h2>
            <p className="text-gray-600 mb-6">
              Sellers must provide accurate information about vehicles listed on our platform.
              Misrepresentation of vehicles may result in account termination.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">4. Privacy</h2>
            <p className="text-gray-600 mb-6">
              Your privacy is important to us. Please review our Privacy Policy to understand
              how we collect and use your information.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">5. Intellectual Property</h2>
            <p className="text-gray-600 mb-6">
              All content on this website is the property of CarFinder and is protected by
              copyright and other intellectual property laws.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">6. Limitation of Liability</h2>
            <p className="text-gray-600 mb-6">
              CarFinder is not responsible for any damages arising from the use of our platform
              or transactions between users.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">7. Changes to Terms</h2>
            <p className="text-gray-600 mb-6">
              We reserve the right to modify these terms at any time. Changes will be effective
              immediately upon posting to the website.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">8. Contact Information</h2>
            <p className="text-gray-600">
              If you have any questions about these Terms, please contact us at:
              <br />
              Email: legal@carfinder.live
              <br />
              Phone: +20 1012217332
            </p>
          </div>

          <div className="mt-8 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-gray-600">
              Last updated: March 1, 2024
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default TermsPage;