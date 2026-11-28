import { farmers, harvests } from '../data/mockData'
import type { Farmer, Harvest } from '../types'

export function getHarvests(): Harvest[] {
  return harvests
}

export function getHarvestById(id: string): Harvest | undefined {
  return harvests.find((harvest) => harvest.id === id)
}

export function getFarmerById(id: string): Farmer | undefined {
  return farmers.find((farmer) => farmer.id === id)
}

export function getHarvestsByFarmer(farmerId: string): Harvest[] {
  return harvests.filter((harvest) => harvest.farmerId === farmerId)
}

export function addHarvest(harvest: Harvest): void {
  harvests.unshift(harvest)
}
