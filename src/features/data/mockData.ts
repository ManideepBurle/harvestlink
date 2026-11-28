import type { Booking, Farmer, Harvest } from '../types'

export const farmers: Farmer[] = [
  {
    id: 'maria-garcia',
    name: 'Maria Garcia',
    location: 'Half Moon Bay, CA',
    bio: 'A third-generation grower tending a small coastal farm with care for the soil and the seasons.',
    avatarUrl: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=160&q=80',
  },
  {
    id: 'james-lee',
    name: 'James Lee',
    location: 'Palo Alto, CA',
    bio: 'Growing vibrant, chemical-free vegetables for neighbors across the Bay Area.',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80',
  },
]

export const harvests: Harvest[] = [
  {
    id: 'heirloom-tomatoes',
    name: 'Heirloom tomatoes',
    description: 'Sun-ripened, mixed varieties picked fresh this morning.',
    category: 'Vegetables',
    price: 4.5,
    unit: 'lb',
    quantity: 36,
    location: 'Half Moon Bay, CA',
    farmerId: 'maria-garcia',
    imageUrl: 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=900&q=85',
    availableFrom: 'Today',
  },
  {
    id: 'rainbow-carrots',
    name: 'Rainbow carrots',
    description: 'Sweet, colorful carrots harvested at their peak.',
    category: 'Vegetables',
    price: 3,
    unit: 'bunch',
    quantity: 24,
    location: 'Palo Alto, CA',
    farmerId: 'james-lee',
    imageUrl: 'https://images.unsplash.com/photo-1445282768818-728615cc910a?auto=format&fit=crop&w=900&q=85',
    availableFrom: 'Tomorrow',
  },
  {
    id: 'strawberries',
    name: 'Sweet strawberries',
    description: 'Small-batch berries with a big, bright summer flavor.',
    category: 'Fruit',
    price: 6,
    unit: 'basket',
    quantity: 18,
    location: 'Half Moon Bay, CA',
    farmerId: 'maria-garcia',
    imageUrl: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=900&q=85',
    availableFrom: 'Today',
  },
]

export const bookings: Booking[] = [
  {
    id: 'HL-2048',
    harvestId: 'heirloom-tomatoes',
    buyerName: 'Alex Morgan',
    quantity: 2,
    pickupDate: '2026-07-18',
    status: 'confirmed',
  },
]
