export async function detectCurrentLocation(): Promise<string> {
  if (typeof window === 'undefined' || !navigator.geolocation) {
    throw new Error('Location detection is not supported by your browser.');
  }

  const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 60_000,
    });
  }).catch((err: GeolocationPositionError) => {
    if (err.code === 1) {
      throw new Error('Location permission denied. Please allow location access or enter manually.');
    }
    throw new Error('Unable to detect current location. Please enter your address manually.');
  });

  const { latitude, longitude } = pos.coords;
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`,
      { headers: { Accept: 'application/json' } },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        display_name?: string;
        address?: {
          house_number?: string;
          road?: string;
          suburb?: string;
          neighbourhood?: string;
          city?: string;
          town?: string;
          state?: string;
          postcode?: string;
        };
      };
      if (data.address) {
        const a = data.address;
        const parts = [
          [a.house_number, a.road].filter(Boolean).join(' '),
          a.neighbourhood || a.suburb,
          a.city || a.town,
          a.state,
          a.postcode,
        ].filter(Boolean);
        if (parts.length >= 2) {
          return parts.join(', ');
        }
      }
      if (data.display_name) {
        return data.display_name.split(',').slice(0, 4).join(',').trim();
      }
    }
  } catch {
    // Fallback to coordinates if reverse geocoding is unreachable
  }

  return `GPS ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}
