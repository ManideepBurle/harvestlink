export type Farmer = {
  id: string
  name: string
  location: string
  bio: string
  avatarUrl: string
}

export type Harvest = {
  id: string
  name: string
  description: string
  category: string
  price: number
  unit: string
  quantity: number
  location: string
  farmerId: string
  imageUrl: string
  availableFrom: string
}

export type Booking = {
  id: string
  harvestId: string
  buyerName: string
  quantity: number
  pickupDate: string
  status: 'pending' | 'confirmed' | 'completed'
}
