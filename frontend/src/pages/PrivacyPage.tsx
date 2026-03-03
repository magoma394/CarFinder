import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import BackToHome from '../components/BackToHome';

const PrivacyPage = () => {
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
            <Lock className="w-10 h-10 text-blue-600" />
            <h1 className="text-4xl font-bold text-gray-900">Privacy Policy</h1>
          </div>

          <div className="prose prose-lg max-w-none">
            <p className="text-gray-600 mb-6">
              At CarFinder, we take your privacy seriously. This Privacy Policy explains how
              we collect, use, and protect your personal information.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">1. Information We Collect</h2>
            <p className="text-gray-600 mb-6">
              We collect information that you provide directly to us, including:
            </p>
            <ul className="list-disc pl-6 text-gray-600 mb-6">
              <li>Name and contact information</li>
              <li>Account credentials</li>
              <li>Vehicle information</li>
              <li>Transaction history</li>
              <li>Communication preferences</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">2. How We Use Your Information</h2>
            <p className="text-gray-600 mb-6">
              We use the collected information to:
            </p>
            <ul className="list-disc pl-6 text-gray-600 mb-6">
              <li>Provide and improve our services</li>
              <li>Process transactions</li>
              <li>Send notifications and updates</li>
              <li>Respond to your requests</li>
              <li>Prevent fraud and abuse</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">3. Information Sharing</h2>
            <p className="text-gray-600 mb-6">
              We do not sell your personal information. We may share your information with:
            </p>
            <ul className="list-disc pl-6 text-gray-600 mb-6">
              <li>Service providers</li>
              <li>Legal authorities when required</li>
              <li>Other users (with your consent)</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">4. Data Security</h2>
            <p className="text-gray-600 mb-6">
              We implement appropriate security measures to protect your personal information
              from unauthorized access, alteration, or destruction.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">5. Your Rights</h2>
            <p className="text-gray-600 mb-6">
              You have the right to:
            </p>
            <ul className="list-disc pl-6 text-gray-600 mb-6">
              <li>Access your personal information</li>
              <li>Correct inaccurate data</li>
              <li>Request deletion of your data</li>
              <li>Opt-out of marketing communications</li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">6. Cookies</h2>
            <p className="text-gray-600 mb-6">
              We use cookies and similar technologies to enhance your experience on our platform.
              You can control cookie settings through your browser preferences.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8 mb-4">7. Contact Us</h2>
            <p className="text-gray-600">
              If you have questions about our Privacy Policy, please contact us at:
              <br />
              Email: privacy@carfinder.live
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

export default PrivacyPage;