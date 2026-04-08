const axios = require('axios');

/**
 * OsmService handles interactions with OpenStreetMap via Overpass API (FREE).
 * Provides geographic safety context like crowd density and nearby safe havens.
 */
class OsmService {
  constructor() {
    this.overpassUrl = 'https://overpass-api.de/api/interpreter';
  }

  /**
   * Fetches nearby safe havens (Police Stations and Hospitals).
   * @param {number} lat Latitude
   * @param {number} lng Longitude
   * @param {number} radius Search radius in meters (default 2km)
   * @returns {Promise<Array>} List of safe haven objects
   */
  async getSafeHavens(lat, lng, radius = 2000) {
    const query = `
      [out:json][timeout:25];
      (
        node["amenity"="police"](around:${radius},${lat},${lng});
        way["amenity"="police"](around:${radius},${lat},${lng});
        node["amenity"="hospital"](around:${radius},${lat},${lng});
        way["amenity"="hospital"](around:${radius},${lat},${lng});
      );
      out body center;
    `;

    try {
      const response = await axios.post(this.overpassUrl, `data=${encodeURIComponent(query)}`);
      
      if (!response.data || !response.data.elements) return [];

      return response.data.elements.map(el => ({
        id: el.id,
        type: el.tags.amenity,
        name: el.tags.name || el.tags.amenity.charAt(0).toUpperCase() + el.tags.amenity.slice(1),
        location: {
          lat: el.lat || (el.center && el.center.lat),
          lng: el.lon || (el.center && el.center.lon)
        },
        address: el.tags['addr:street'] ? `${el.tags['addr:housenumber'] || ''} ${el.tags['addr:street']}` : 'Address not available'
      }));
    } catch (error) {
      console.error('Overpass API Error (Safe Havens):', error.message);
      return [];
    }
  }

  /**
   * Estimates crowd density (0-100) based on the count of nearby POIs.
   * High POI count (shops, restaurants, transit) correlates with higher pedestrian activity.
   * @param {number} lat Latitude
   * @param {number} lng Longitude
   * @param {number} radius Search radius in meters (default 500m)
   * @returns {Promise<number>} Density score 0-100
   */
  async estimateCrowdDensity(lat, lng, radius = 500) {
    const query = `
      [out:json][timeout:25];
      (
        node["amenity"~"restaurant|cafe|bar|marketplace|theatre"](around:${radius},${lat},${lng});
        node["public_transport"="stop_position"](around:${radius},${lat},${lng});
        node["shop"~"supermarket|mall"](around:${radius},${lat},${lng});
        node["tourism"="attraction"](around:${radius},${lat},${lng});
      );
      out count;
    `;

    try {
      const response = await axios.post(this.overpassUrl, `data=${encodeURIComponent(query)}`);
      
      // Overpass 'out count' returns metadata in elements[0]
      const count = parseInt(response.data.elements[0].tags.total) || 0;
      
      /**
       * Density Heuristic:
       * 0-5 POIs: Low (0-25)
       * 6-15 POIs: Medium (26-75)
       * 15+ POIs: High (76-100)
       */
      const density = Math.min(100, Math.round((count / 15) * 100));
      return density;
    } catch (error) {
      console.error('Overpass API Error (Density):', error.message);
      return 15; // Fallback to conservative estimate
    }
  }
}

module.exports = new OsmService();
