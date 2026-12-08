import { Donor } from '../types'

export const DEFAULT_CITIES = [
  'Ahmedabad',
  'Anand',
  'Bengaluru',
  'Bharuch',
  'Bhavnagar',
  'Delhi',
  'Gandhidham',
  'Gandhinagar',
  'Jamnagar',
  'Junagadh',
  'Mehsana',
  'Morbi',
  'Mumbai',
  'Navsari',
  'Porbandar',
  'Pune',
  'Rajkot',
  'Surat',
  'Vadodara',
  'Vapi'
]

/**
 * Capitalizes the first letter of each word while preserving spaces as the user types.
 */
export function toTitleCaseInput(value: string): string {
  return value.replace(/(^|\s)\S/g, (char) => char.toUpperCase())
}

export function getCityOptions(donors: Donor[] = []): string[] {
  const set = new Set<string>(DEFAULT_CITIES)
  for (const d of donors) {
    if (d.city && d.city.trim()) {
      set.add(d.city.trim())
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b))
}
