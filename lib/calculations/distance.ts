interface Address {
  street: string
  postalCode: string
  city: string
}

interface GeocodeResult {
  lon: number
  lat: number
}

async function geocodeAddress(address: Address): Promise<GeocodeResult> {
  const query = `${address.street}, ${address.postalCode} ${address.city}, Germany`
  const url = `https://api.openrouteservice.org/geocode/search?api_key=${process.env.OPENROUTESERVICE_API_KEY}&text=${encodeURIComponent(query)}&boundary.country=DE&size=1`

  const res = await fetch(url)
  if (!res.ok) throw new Error(`Geocoding failed: ${res.statusText}`)

  const data = await res.json()
  if (!data.features?.length) throw new Error(`Address not found: ${query}`)

  const [lon, lat] = data.features[0].geometry.coordinates
  return { lon, lat }
}

export async function fetchDistanceKm(home: Address, office: Address): Promise<number> {
  const [homeCoords, officeCoords] = await Promise.all([
    geocodeAddress(home),
    geocodeAddress(office),
  ])

  // Use driving-car profile with distance optimization (not time optimization)
  // This matches the Finanzamt definition: "kürzeste Straßenverbindung"
  const url = `https://api.openrouteservice.org/v2/directions/driving-car`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: process.env.OPENROUTESERVICE_API_KEY!,
    },
    body: JSON.stringify({
      coordinates: [
        [homeCoords.lon, homeCoords.lat],
        [officeCoords.lon, officeCoords.lat],
      ],
      preference: 'shortest', // kürzeste Straßenverbindung (Finanzamt-Definition)
    }),
  })

  if (!res.ok) throw new Error(`Distance calculation failed: ${res.statusText}`)

  const data = await res.json()
  const distanceMeters: number = data.routes[0].summary.distance
  return Math.round((distanceMeters / 1000) * 10) / 10 // round to 1 decimal
}
