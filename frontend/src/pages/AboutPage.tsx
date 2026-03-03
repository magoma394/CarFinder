import { motion } from 'framer-motion';
import { Users, Award, Clock, Shield } from 'lucide-react';
import BackToHome from '../components/BackToHome';

// Import team member images
import Mahmoud from '../assets/teamMembers/4221183.jpg';
import Ahmed from '../assets/teamMembers/4221124.jpg';
import Adham from '../assets/teamMembers/4221326.jpg';
import Noor from '../assets/teamMembers/4221290.jpg';
import Moaz from '../assets/teamMembers/4221386.jpg';
import Osama from '../assets/teamMembers/4221147.jpg';

// Team member data
const teamMembers = [
  {
    id: 1,
    name: 'Mahmoud Gomaa',
    role: 'Frontend Developer & UI Designer',
    image: Mahmoud,
  },
  {
    id: 2,
    name: 'Ahmed Saad',
    role: 'Frontend DEveloper',
    image: Ahmed,
  },
  {
    id: 3,
    name: 'Adham Ahmed',
    role: 'UX Designer',
    image: Adham,
  },
  {
    id: 4,
    name: 'Noor Hossam',
    role: 'Backend Developer',
    image: Noor,
  },
  {
    id: 5,
    name: 'Moaaz Awad',
    role: 'Backend Developer',
    image: Moaz,
  },
  {
    id: 6,
    name: 'Osama Alkassaby',
    role: 'Devops Engineer',
    image: Osama,
  }
];

const AboutPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-500 to-cyan-500">
      <BackToHome />
      
      <div className="max-w-6xl mx-auto px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-xl p-8"
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-8">About CarFinder</h1>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-12">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Our Mission</h2>
              <p className="text-gray-600 leading-relaxed">
                At CarFinder, we're dedicated to revolutionizing the car buying experience. 
                Our mission is to provide a seamless, transparent, and efficient platform 
                that connects car buyers with their perfect vehicle match.
              </p>
            </div>
            
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Our Vision</h2>
              <p className="text-gray-600 leading-relaxed">
                We envision a future where finding and purchasing your ideal car is as 
                simple as a few clicks. By leveraging technology and data, we're making 
                this vision a reality for thousands of satisfied customers.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="p-6 bg-blue-50 rounded-xl"
            >
              <Users className="w-12 h-12 text-blue-600 mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">Expert Team</h3>
              <p className="text-gray-600">
                Our dedicated team brings years of automotive expertise to help you make informed decisions.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="p-6 bg-green-50 rounded-xl"
            >
              <Award className="w-12 h-12 text-green-600 mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">Quality First</h3>
              <p className="text-gray-600">
                We maintain high standards for every vehicle listed on our platform.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="p-6 bg-purple-50 rounded-xl"
            >
              <Clock className="w-12 h-12 text-purple-600 mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">Time Saving</h3>
              <p className="text-gray-600">
                Our efficient process helps you find your perfect car in record time.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="p-6 bg-orange-50 rounded-xl"
            >
              <Shield className="w-12 h-12 text-orange-600 mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">Secure Platform</h3>
              <p className="text-gray-600">
                Your safety and security are our top priorities in every transaction.
              </p>
            </motion.div>
          </div>

          {/* Team Members Section - Updated with square images */}
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-8">Meet Our Team</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {teamMembers.map((member, index) => (
                <motion.div
                  key={member.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * index }}
                  whileHover={{ scale: 1.03 }}
                  className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200"
                >
                  {/* Square image container */}
                  <div className="w-full aspect-square overflow-hidden">
                    <img 
                      src={member.image} 
                      alt={member.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  {/* Text content */}
                  <div className="p-4 text-center">
                    <h3 className="text-xl font-bold text-gray-900">{member.name}</h3>
                    <p className="text-blue-600 mt-1">{member.role}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="bg-gray-50 rounded-xl p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Our Story</h2>
            <p className="text-gray-600 leading-relaxed mb-6">
              Founded in 2023, CarFinder emerged from a simple idea: make car buying 
              better for everyone. We noticed the frustration and complexity in the 
              traditional car buying process and decided to create a solution that 
              puts the power back in the hands of buyers and sellers alike.
            </p>
            <p className="text-gray-600 leading-relaxed">
              Today, we're proud to serve thousands of customers, connecting them 
              with their dream cars through our innovative platform. Our commitment 
              to transparency, quality, and customer satisfaction drives everything 
              we do.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AboutPage;