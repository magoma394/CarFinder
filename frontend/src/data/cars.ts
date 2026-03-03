import evIcon from '../assets/ev.svg';
import suvIcon from '../assets/suv.svg';
import sedanIcon from '../assets/sedan.svg';
import truckIcon from '../assets/truck.svg';
import hybridIcon from '../assets/Hybrid.svg';

export interface CarType {
  type: string;
  icon: string;
  description: string;
  longDescription: string;
}

export const carTypes: CarType[] = [
  {
    type: 'SUV',
    icon: suvIcon,
    description: 'Versatile vehicles with higher ground clearance and spacious interiors',
    longDescription: 'Sport Utility Vehicles combine the comfort of a car with the capability of an off-road vehicle. Perfect for families and adventure seekers alike.'
  },
  {
    type: 'Sedan',
    icon: sedanIcon,
    description: 'Classic four-door cars with comfortable passenger space',
    longDescription: 'Sedans offer the perfect balance of comfort, efficiency, and style. Ideal for daily commuting and family trips with excellent fuel economy.'
  },
  {
    type: 'EV',
    icon: evIcon,
    description: 'Zero-emission vehicles powered by electricity',
    longDescription: 'Electric Vehicles represent the future of automotive technology, offering zero emissions, lower running costs, and cutting-edge features.'
  },
  {
    type: 'Truck',
    icon: truckIcon,
    description: 'Powerful vehicles built for hauling and tough jobs',
    longDescription: 'Pickup trucks deliver unmatched utility and power, perfect for both work and recreation. Built tough to handle any challenge.'
  },
  {
    type: 'Hybrid',
    icon: hybridIcon,
    description: 'Eco-friendly vehicles combining gas and electric power',
    longDescription: 'Hybrid vehicles offer the best of both worlds - combining the efficiency of electric power with the convenience of traditional fuel engines.'
  }
];