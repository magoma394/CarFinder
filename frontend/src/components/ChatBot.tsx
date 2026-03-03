import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Send, Trash2, Eraser, ExternalLink, AlertCircle, ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../services/api';

interface Message {
  id: string;
  text: string;
  isBot: boolean;
  options?: string[];
  carSuggestion?: {
    id: string;
    name: string;
    brand: string;
    price: string;
    photoLink?: string;
    condition?: string;
    condition_en?: string;
    good_price?: boolean;
  };
  error?: boolean;
  isRetry?: boolean;
}

interface UserPreferences {
  budget?: string;
  type?: string;
  condition?: string;
  features?: string[];
}

const INITIAL_MESSAGE: Message = { 
  id: 'welcome',
  text: "👋 Hi! I'm your car assistant. I'll help you find the perfect car. What's your budget range in EGP?",
  isBot: true,
  options: ['Under 500,000', '500,000 - 1,000,000', '1,000,000 - 2,000,000', 'Above 2,000,000']
};

const QUESTIONS = [
  {
    text: "What's your budget range in EGP?",
    options: ['Under 500,000', '500,000 - 1,000,000', '1,000,000 - 2,000,000', 'Above 2,000,000']
  },
  {
    text: "Great! What type of car are you interested in?",
    options: ['Sedan', 'SUV', 'Electric', 'Hybrid']
  },
  {
    text: "Would you prefer a new or used car?",
    options: ['New', 'Used', 'No preference']
  },
  {
    text: "Last question! Which feature matters most to you?",
    options: ['Fuel efficiency', 'Safety features', 'Technology', 'Performance']
  }
];

// Store chat state globally to persist between component mounts
let globalMessages: Message[] = [INITIAL_MESSAGE];
const subscribers = new Set<(messages: Message[]) => void>();

const updateMessages = (newMessages: Message[]) => {
  globalMessages = newMessages;
  subscribers.forEach(callback => callback(newMessages));
};

const ChatBot = ({ fullPage = false }) => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState(globalMessages);
  const [isJumping, setIsJumping] = useState(false);
  const [userPreferences, setUserPreferences] = useState<UserPreferences>({});
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [hasError, setHasError] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  const jumpTimeoutRef = useRef<NodeJS.Timeout>();
  const lastInteractionRef = useRef<number>(Date.now());
  const retryTimeoutRef = useRef<NodeJS.Timeout>();

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const callback = (newMessages: Message[]) => setMessages(newMessages);
    subscribers.add(callback);
    return () => {
      subscribers.delete(callback);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (chatRef.current && !chatRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen && !fullPage) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, fullPage]);

  useEffect(() => {
    const startJumpingTimeout = () => {
      if (jumpTimeoutRef.current) {
        clearTimeout(jumpTimeoutRef.current);
      }

      jumpTimeoutRef.current = setTimeout(() => {
        if (!isOpen && Date.now() - lastInteractionRef.current >= 3000) {
          setIsJumping(true);
          setTimeout(() => {
            setIsJumping(false);
            startJumpingTimeout();
          }, 1000);
        }
      }, 3000);
    };

    const handleInteraction = () => {
      lastInteractionRef.current = Date.now();
      setIsJumping(false);
      startJumpingTimeout();
    };

    startJumpingTimeout();

    window.addEventListener('mousemove', handleInteraction);
    window.addEventListener('click', handleInteraction);
    window.addEventListener('keydown', handleInteraction);

    return () => {
      if (jumpTimeoutRef.current) {
        clearTimeout(jumpTimeoutRef.current);
      }
      window.removeEventListener('mousemove', handleInteraction);
      window.removeEventListener('click', handleInteraction);
      window.removeEventListener('keydown', handleInteraction);
    };
  }, [isOpen]);

  const simulateTyping = async (text: string) => {
    setIsTyping(true);
    // Simulate natural typing delay (100-150ms per word)
    const words = text.split(' ').length;
    const typingDelay = Math.max(500, Math.min(words * 100, 2000));
    await new Promise(resolve => setTimeout(resolve, typingDelay));
    setIsTyping(false);
  };

  const deleteMessage = (messageId: string) => {
    const newMessages = messages.filter(msg => msg.id !== messageId);
    updateMessages(newMessages);
  };

  const clearChat = () => {
    updateMessages([INITIAL_MESSAGE]);
    setCurrentQuestion(0);
    setUserPreferences({});
    setHasError(false);
  };

  const suggestCar = async () => {
    try {
      let searchParams: any = {};
      
      if (userPreferences.budget) {
        const budgetRanges: Record<string, [number, number]> = {
          'Under 500,000': [0, 500000],
          '500,000 - 1,000,000': [500000, 1000000],
          '1,000,000 - 2,000,000': [1000000, 2000000],
          'Above 2,000,000': [2000000, 999999999]
        };
        const [min, max] = budgetRanges[userPreferences.budget];
        searchParams.minPrice = min;
        searchParams.maxPrice = max;
      }

      if (userPreferences.type) {
        searchParams.type = userPreferences.type;
      }

      if (userPreferences.condition) {
        searchParams.condition = userPreferences.condition === 'No preference' ? undefined : userPreferences.condition;
      }

      const cars = await api.searchCars(searchParams);
      
      if (cars.length > 0) {
        const suggestedCar = cars[0];
        return {
          id: suggestedCar.id,
          name: suggestedCar.name,
          brand: suggestedCar.brand,
          price: suggestedCar.price || suggestedCar.officialPrice || 'Price on request',
          photoLink: suggestedCar.photoLink,
          condition: suggestedCar.condition,
          condition_en: suggestedCar.condition_en,
          good_price: suggestedCar.good_price
        };
      }
      return null;
    } catch (error) {
      console.error('Error suggesting car:', error);
      throw error;
    }
  };

  const handleOptionSelect = async (option: string) => {
    try {
      setIsLoading(true);
      setHasError(false);
      const newMessages = [...messages, { id: Date.now() + '-user', text: option, isBot: false }];
      
      // Update user preferences
      switch (currentQuestion) {
        case 0:
          setUserPreferences(prev => ({ ...prev, budget: option }));
          break;
        case 1:
          setUserPreferences(prev => ({ ...prev, type: option }));
          break;
        case 2:
          setUserPreferences(prev => ({ ...prev, condition: option }));
          break;
        case 3:
          setUserPreferences(prev => ({ ...prev, features: [...(prev.features || []), option] }));
          break;
      }

      // Add user's selection
      updateMessages(newMessages);

      // Simulate bot typing
      await simulateTyping(QUESTIONS[currentQuestion + 1]?.text || "Let me find a car that matches your preferences...");

      if (currentQuestion < QUESTIONS.length - 1) {
        // Move to next question
        newMessages.push({
          id: Date.now() + '-bot',
          text: QUESTIONS[currentQuestion + 1].text,
          isBot: true,
          options: QUESTIONS[currentQuestion + 1].options
        });
        setCurrentQuestion(prev => prev + 1);
      } else {
        // Final suggestion
        newMessages.push({
          id: Date.now() + '-bot',
          text: "Perfect! Let me find a car that matches your preferences...",
          isBot: true
        });

        // Simulate search delay
        await new Promise(resolve => setTimeout(resolve, 1500));

        try {
          const suggestedCar = await suggestCar();
          if (suggestedCar) {
            const priceComment = suggestedCar.good_price ? "This car is currently offered at a good price! 🎯" : "";
            
            newMessages.push({
              id: Date.now() + '-suggestion',
              text: `I found a great match for you! ${priceComment}`,
              isBot: true,
              carSuggestion: suggestedCar
            });

            // Add follow-up options
            newMessages.push({
              id: Date.now() + '-followup',
              text: "Would you like to:",
              isBot: true,
              options: ['See more cars like this', 'Start a new search', 'View car details']
            });
          } else {
            newMessages.push({
              id: Date.now() + '-no-suggestion',
              text: "I couldn't find an exact match for your preferences. Would you like to:",
              isBot: true,
              options: ['Adjust your preferences', 'Browse all cars', 'Start over']
            });
          }
        } catch (error) {
          handleError(error, newMessages);
        }
      }

      updateMessages(newMessages);
    } catch (error) {
      handleError(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleError = (error: any, currentMessages: Message[] = messages) => {
    console.error('Error in chat flow:', error);
    setHasError(true);
    
    const errorMessage = {
      id: Date.now() + '-error',
      text: "I'm having trouble finding cars right now. Would you like to:",
      isBot: true,
      error: true,
      options: ['Try again', 'Start over', 'Browse all cars']
    };

    updateMessages([...currentMessages, errorMessage]);
    toast.error("Failed to search cars. Please try again.");

    // Set up automatic retry
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
    }
    retryTimeoutRef.current = setTimeout(() => {
      if (hasError) {
        handleRetry();
      }
    }, 5000);
  };

  const handleRetry = () => {
    const lastUserMessage = [...messages].reverse().find(msg => !msg.isBot);
    if (lastUserMessage) {
      const newMessages = messages.filter(msg => !msg.error);
      updateMessages(newMessages);
      handleOptionSelect(lastUserMessage.text);
    }
  };

  const handleUserMessage = (userMessage: string) => {
    if (!userMessage.trim()) return;
    handleOptionSelect(userMessage);
  };

  const handleFollowUpOption = (option: string) => {
    switch (option) {
      case 'See more cars like this':
        // Get the last car suggestion from messages
        const lastSuggestion = [...messages].reverse().find(msg => msg.carSuggestion)?.carSuggestion;
        if (lastSuggestion) {
          // Navigate to search with current preferences and suggested car type
          navigate('/type/' + userPreferences.type?.toLowerCase(), {
            state: { preferences: userPreferences }
          });
        } else {
          navigate('/');
        }
        break;

      case 'Start a new search':
        clearChat();
        break;

      case 'View car details':
        // Get the last car suggestion from messages
        const carToView = [...messages].reverse().find(msg => msg.carSuggestion)?.carSuggestion;
        if (carToView) {
          navigate(`/cars/${carToView.id}`);
        } else {
          toast.error("Car details not found");
        }
        break;

      case 'Browse all cars':
        navigate('/');
        break;

      case 'Try again':
        handleRetry();
        break;

      case 'Adjust your preferences':
        // Go back one question
        const previousQuestionIndex = Math.max(0, currentQuestion - 1);
        setCurrentQuestion(previousQuestionIndex);
        const newMessages = [...messages];
        // Remove the last two messages (error and options)
        newMessages.splice(-2);
        newMessages.push({
          id: Date.now() + '-bot',
          text: "Let's adjust your preferences. " + QUESTIONS[previousQuestionIndex].text,
          isBot: true,
          options: QUESTIONS[previousQuestionIndex].options
        });
        updateMessages(newMessages);
        break;

      case 'Start over':
        clearChat();
        break;

      default:
        handleOptionSelect(option);
    }
  };

  const showClearButton = messages.length > 1;

  const chatContent = (
    <div 
      ref={chatRef}
      className={`bg-white rounded-lg shadow-xl flex flex-col ${
        fullPage ? 'w-full max-w-3xl mx-auto h-[calc(100vh-2rem)]' : 'w-96 h-[32rem]'
      }`}
    >
      <div className="p-4 border-b flex justify-between items-center bg-white/90 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center gap-2">
          {hasError && (
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          )}
          <h3 className="text-lg font-semibold text-gray-800">Car Assistant</h3>
        </div>
        <div className="flex items-center gap-3">
          {showClearButton && (
            <button
              onClick={clearChat}
              className="text-red-500 hover:text-red-600 transition-colors flex items-center gap-1 text-sm"
            >
              <Eraser size={16} />
              <span>Clear Chat</span>
            </button>
          )}
          {!fullPage && (
            <Link
              to="/chat"
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              Open Full Chat
            </Link>
          )}
          {!fullPage && (
            <button 
              onClick={() => setIsOpen(false)} 
              className="text-gray-500 hover:text-gray-700 transition-colors"
            >
              <X size={20} />
            </button>
          )}
        </div>
      </div>
      
      <div 
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin"
      >
        {messages.map((message) => (
          <motion.div
            key={message.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className={`flex group ${message.isBot ? 'justify-start' : 'justify-end'}`}
          >
            <div className="relative max-w-[280px]">
              <div
                className={`p-3 rounded-2xl ${
                  message.isBot
                    ? message.error 
                      ? 'bg-red-50 text-red-800'
                      : 'bg-gray-100 text-gray-800'
                    : 'bg-blue-600 text-white'
                }`}
              >
                {message.error && (
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle size={16} className="text-red-600" />
                    <span className="font-medium">Error</span>
                  </div>
                )}
                {message.text}
                
                {message.options && (
                  <div className="mt-3 space-y-2">
                    {message.options.map((option) => (
                      <button
                        key={option}
                        onClick={() => handleFollowUpOption(option)}
                        className="block w-full text-left px-3 py-2 rounded-lg bg-white text-gray-800 hover:bg-gray-50 transition-colors"
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}

                {message.carSuggestion && (
                  <div 
                    className="mt-3 bg-white rounded-lg overflow-hidden shadow-md cursor-pointer hover:shadow-lg transition-shadow"
                    onClick={() => navigate(`/cars/${message.carSuggestion?.id}`)}
                  >
                    {message.carSuggestion.photoLink && (
                      <img
                        src={message.carSuggestion.photoLink}
                        alt={`${message.carSuggestion.brand} ${message.carSuggestion.name}`}
                        className="w-full h-32 object-cover"
                        onError={(e) => {
                          e.currentTarget.src = 'https://via.placeholder.com/400x300?text=No+Image';
                        }}
                      />
                    )}
                    <div className="p-3">
                      <h4 className="font-semibold text-gray-900">
                        {message.carSuggestion.brand} {message.carSuggestion.name}
                      </h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-blue-600 font-medium">
                          {message.carSuggestion.price}
                        </span>
                        {message.carSuggestion.good_price && (
                          <span className="text-green-600 text-sm">
                            Good price
                          </span>
                        )}
                      </div>
                      {message.carSuggestion.condition_en && (
                        <p className="text-sm text-gray-600 mt-1">
                          {message.carSuggestion.condition_en}
                        </p>
                      )}
                      <button className="mt-2 text-sm text-blue-600 flex items-center gap-1">
                        View Details
                        <ExternalLink size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <button
                onClick={() => deleteMessage(message.id)}
                className={`absolute ${message.isBot ? '-left-8' : '-right-8'} top-1/2 -translate-y-1/2 
                  opacity-0 group-hover:opacity-100 transition-opacity duration-200
                  text-red-500 hover:text-red-600`}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </motion.div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-2xl p-3">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        {isLoading && !isTyping && (
          <div className="flex justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-500 border-t-transparent" />
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t bg-white/90 backdrop-blur-sm sticky bottom-0">
        <div className="relative">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Type your message..."
            className="w-full p-3 pr-12 border rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                handleUserMessage(inputValue);
                setInputValue('');
              }
            }}
          />
          <button
            onClick={() => {
              handleUserMessage(inputValue);
              setInputValue('');
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-blue-600 hover:text-blue-700 transition-colors"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );

  if (fullPage) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        {chatContent}
      </div>
    );
  }

  return (
    <>
      <motion.div
        className="fixed bottom-6 right-6 z-50"
        initial={false}
        animate={isJumping ? {
          y: [0, -16, 0, -8, 0],
          transition: {
            duration: 1,
            times: [0, 0.2, 0.4, 0.6, 0.8],
            ease: "easeInOut"
          }
        } : {}}
      >
        <motion.button
          onClick={() => setIsOpen(true)}
          className="bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 transition-colors"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <MessageCircle size={24} />
        </motion.button>
      </motion.div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 right-6 z-50"
          >
            {chatContent}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ChatBot;