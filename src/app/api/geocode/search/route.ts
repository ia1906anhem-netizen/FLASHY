import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawQuery = searchParams.get('q') || '';
  const query = rawQuery.trim();

  if (!query || query.length < 2) {
    return NextResponse.json([]);
  }

  try {
    // Tự động bổ sung "Vietnam" nếu người dùng chỉ gõ tên riêng
    const searchQuery = query.toLowerCase().includes('vietnam') ? query : `${query}, Vietnam`;

    // Gọi đồng thời cả 2 Provider Geocoding lớn nhất hoàn toàn FREE
    const [nominatimRes, photonRes] = await Promise.allSettled([
      fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=8&countrycodes=vn&accept-language=vi`, {
        headers: { 'User-Agent': 'FLASHY-App-Search/1.0', 'Accept-Language': 'vi' },
        signal: AbortSignal.timeout(5000),
      }).then(r => r.json()),
      fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=8&lang=en&lat=10.7769&lon=106.7009`, {
        signal: AbortSignal.timeout(5000),
      }).then(r => r.json())
    ]);

    let results: any[] = [];

    // Parse kết quả từ Nominatim
    if (nominatimRes.status === 'fulfilled' && Array.isArray(nominatimRes.value)) {
      results.push(...nominatimRes.value.map((item: any) => ({
        place_id: `nom-${item.place_id}`,
        display_name: item.display_name,
        name: item.name || item.display_name?.split(',')[0]?.trim() || 'Địa điểm',
        lat: parseFloat(item.lat),
        lon: parseFloat(item.lon),
        type: item.type || item.class || '',
        osmClass: item.class || '',
        isVietnam: true,
      })));
    }

    // Parse kết quả từ Photon (GeoJSON)
    if (photonRes.status === 'fulfilled' && photonRes.value?.features) {
      const photonItems = photonRes.value.features.map((f: any) => {
        const p = f.properties;
        const nameParts = [p.name, p.street, p.district, p.city, p.country].filter(Boolean);
        return {
          place_id: `pho-${p.osm_id || Math.random()}`,
          display_name: nameParts.join(', '),
          name: p.name || nameParts[0] || 'Địa điểm',
          lat: f.geometry.coordinates[1],
          lon: f.geometry.coordinates[0],
          type: p.osm_value || p.osm_key || '',
          osmClass: p.osm_key || '',
          isVietnam: (p.country || '').toLowerCase().includes('vietnam') || (p.country || '').toLowerCase().includes('việt nam')
        };
      });
      // Lọc ưu tiên các địa điểm tại Việt Nam
      results.push(...photonItems.filter((item: any) => item.isVietnam));
    }

    // Loại bỏ các địa điểm trùng lặp gần tọa độ nhau
    const uniqueResults = results.filter((item, index, self) =>
      !isNaN(item.lat) &&
      !isNaN(item.lon) &&
      index === self.findIndex((t) => (
        Math.abs(t.lat - item.lat) < 0.001 && Math.abs(t.lon - item.lon) < 0.001
      ))
    );

    const getPriorityScore = (item: any): number => {
      const type = String(item.type || '').toLowerCase();
      const osmClass = String(item.osmClass || '').toLowerCase();
      const text = `${item.name || ''} ${item.display_name || ''}`.toLowerCase();

      let score = 0;
      if (['city', 'town', 'administrative', 'province', 'municipality'].includes(type) || osmClass === 'boundary') {
        score += 100;
      } else if (['village', 'suburb', 'quarter', 'neighbourhood', 'district', 'island'].includes(type) || osmClass === 'place') {
        score += 75;
      } else if (['tourism', 'attraction', 'park', 'beach', 'landmark', 'historic', 'leisure'].includes(type) || ['tourism', 'leisure'].includes(osmClass)) {
        score += 60;
      } else if (osmClass === 'amenity') {
        score += 40;
      }

      if (
        ['motorway', 'motorway_link', 'trunk', 'trunk_link', 'road', 'highway'].includes(type) ||
        osmClass === 'highway' ||
        text.includes('expressway') ||
        text.includes('cao tốc')
      ) {
        score -= 120;
      }

      return score;
    };

    uniqueResults.sort((a, b) => getPriorityScore(b) - getPriorityScore(a));

    return NextResponse.json(uniqueResults.slice(0, 8));
  } catch (error) {
    console.error('Geocode search error:', error);
    return NextResponse.json([]);
  }
}
