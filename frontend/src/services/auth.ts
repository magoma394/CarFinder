import axios from 'axios';

const API_BASE_URL = import.meta.env.DEV ? '/api' : 'http://localhost:8080/api';

export interface User {
  id: string;
  email: string;
  role: 'admin' | 'buyer' | 'seller' | 'dealer';
  first_name?: string;
  last_name?: string;
  phone?: string;
  company_name?: string;
  business_address?: string;
  verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface RegisterData {
  email: string;
  password: string;
  role: 'buyer' | 'seller' | 'dealer';
  first_name?: string;
  last_name?: string;
  phone?: string;
  company_name?: string;
  business_address?: string;
}

axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const auth = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    try {
      console.log('Attempting login for:', email);

      const response = await axios.post(`${API_BASE_URL}/auth/login`, {
        email,
        password,
      });
      
      console.log('Login response:', response.data);
      
      // Check if the response has the expected structure
      if (!response.data || (!response.data.token && !response.data.user)) {
        console.error('Invalid login response structure:', response.data);
        throw new Error('Invalid response from server');
      }

      // Extract token and user from response
      const token = response.data.token;
      const user = response.data.user || { 
        id: response.data.user?.id || '1',
        email: response.data.user?.email || email,
        role: response.data.user?.role || 'seller', 
        verified: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      // Store user data and token
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', token);
      
      console.log('Login successful for user:', user.email);
      return { token, user };
    } catch (error: any) {
      console.error('Login error:', error.response?.data || error.message);
      if (error.response?.status === 401) {
        throw new Error('Invalid email or password');
      }
      if (error.response?.data?.message) {
        throw new Error(error.response.data.message);
      }
      throw new Error('Login failed. Please try again.');
    }
  },

  register: async (data: RegisterData): Promise<User> => {
    try {
      // Create base request data structure
      const requestData: any = {
        email: data.email.trim(),
        password: data.password,
        role: data.role,
        first_name: data.first_name?.trim(),
        last_name: data.last_name?.trim(),
        phone: data.phone?.trim() || undefined
      };

      // For dealer role, add the dealer_details object with the correct structure
      if (data.role === 'dealer' && data.company_name && data.business_address) {
        requestData.dealer_details = {
          company_name: data.company_name.trim(),
          address: data.business_address.trim()
        };
      }

      console.log('Registration request data:', requestData);
      
      // Try API_BASE_URL first (which handles proxy in dev mode)
      try {
        console.log(`Attempting registration via ${API_BASE_URL}...`);
        const response = await axios.post(`${API_BASE_URL}/auth/register`, requestData);
        console.log('Registration successful:', response.data);
        
        // Create user object from response data
        const user: User = {
          id: response.data.id || '1',
          email: response.data.email || data.email,
          role: response.data.role || data.role,
          first_name: response.data.first_name || data.first_name,
          last_name: response.data.last_name || data.last_name,
          phone: response.data.phone || data.phone,
          company_name: response.data.dealer_details?.company_name || data.company_name,
          business_address: response.data.dealer_details?.address || data.business_address,
          verified: response.data.verified || false,
          created_at: response.data.created_at || new Date().toISOString(),
          updated_at: response.data.updated_at || new Date().toISOString()
        };
        
        return user;
      } catch (proxyError: any) {
        console.error('Proxy registration failed:', proxyError.response?.data || proxyError.message);
        
        // Fall back to direct backend URL if the proxy approach fails
        console.log('Falling back to direct backend connection...');
        const directResponse = await axios.post('http://localhost:8080/api/auth/register', requestData);
        
        if (!directResponse.data) {
          throw new Error('No response data received');
        }
        
        console.log('Direct registration successful:', directResponse.data);
        
        // Create user object from direct response data
        const user: User = {
          id: directResponse.data.id || '1',
          email: directResponse.data.email || data.email,
          role: directResponse.data.role || data.role,
          first_name: directResponse.data.first_name || data.first_name,
          last_name: directResponse.data.last_name || data.last_name,
          phone: directResponse.data.phone || data.phone,
          company_name: directResponse.data.dealer_details?.company_name || data.company_name,
          business_address: directResponse.data.dealer_details?.address || data.business_address,
          verified: directResponse.data.verified || false,
          created_at: directResponse.data.created_at || new Date().toISOString(),
          updated_at: directResponse.data.updated_at || new Date().toISOString()
        };
        
        return user;
      }
    } catch (error: any) {
      console.error('Registration error:', error.response?.data || error.message);
      if (error.response?.status === 409) {
        throw new Error('Email already exists');
      }
      if (error.response?.data?.message) {
        throw new Error(error.response.data.message);
      }
      throw new Error('Registration failed. Please try again.');
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  isAuthenticated: (): boolean => {
    return !!localStorage.getItem('token');
  },

  getUser: (): User | null => {
    const userData = localStorage.getItem('user');
    return userData ? JSON.parse(userData) : null;
  },

  hasRole: (requiredRole: string): boolean => {
    const user = auth.getUser();
    return user?.role === requiredRole;
  },

  redirectBasedOnRole: (role: string): string => {
    switch (role) {
      case 'admin':
        return '/admin-dashboard';
      case 'buyer':
        return '/buyer-dashboard';
      case 'seller':
        return '/seller-dashboard';
      case 'dealer':
        return '/dealer-dashboard';
      default:
        return '/';
    }
  },

  validatePassword: (password: string): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];
    
    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }
    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }
    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number');
    }
    if (!/[!@#$%^&*]/.test(password)) {
      errors.push('Password must contain at least one special character (!@#$%^&*)');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
};

export default auth;