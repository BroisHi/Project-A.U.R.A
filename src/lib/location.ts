export type LocationData = {
  country: string;
  regionName: string;
  city: string;
  timezone: string;
};

const locationCache = new Map<string, { data: LocationData; expires: number }>();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes cache

export async function getUserLocation(ip: string): Promise<LocationData> {
  const now = Date.now();
  
  // Use a fallback key for local loopbacks
  const cacheKey = (!ip || ip === "::1" || ip === "127.0.0.1" || ip === "unknown") ? "localhost" : ip;
  
  const cached = locationCache.get(cacheKey);
  if (cached && cached.expires > now) {
    return cached.data;
  }

  const fallbackData: LocationData = {
    country: "United States",
    regionName: "California",
    city: "San Francisco",
    timezone: "America/Los_Angeles",
  };

  try {
    // If it's a local address, query without IP to get the host's public IP location
    const url = cacheKey === "localhost" 
      ? "http://ip-api.com/json/" 
      : `http://ip-api.com/json/${ip}`;
      
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), 3000);

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(id);

    if (res.ok) {
      const data = await res.json();
      if (data.status === "success") {
        const loc: LocationData = {
          country: data.country || fallbackData.country,
          regionName: data.regionName || fallbackData.regionName,
          city: data.city || fallbackData.city,
          timezone: data.timezone || fallbackData.timezone,
        };
        locationCache.set(cacheKey, { data: loc, expires: now + CACHE_TTL });
        return loc;
      }
    }
  } catch (err) {
    console.error("Failed to fetch location by IP, using fallback:", err);
  }

  return fallbackData;
}
