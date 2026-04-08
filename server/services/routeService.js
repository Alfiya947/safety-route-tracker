const axios = require('axios');

/**
 * RouteService handles navigation logic using OpenRouteService (FREE tier).
 * API Documentation: https://openrouteservice.org/dev/#/api-docs/v2/directions/{profile}/post
 */
class RouteService {
  constructor() {
    // OpenRouteService free tier profile
    this.profile = 'driving-car';
    this.baseUrl = `https://api.openrouteservice.org/v2/directions/${this.profile}`;
  }

  /**
   * Fetches the safest/fastest route from start to end coordinates.
   * @param {Array} start [longitude, latitude]
   * @param {Array} end [longitude, latitude]
   * @returns {Promise<Array>} List of route objects
   */
  async getRoutes(start, end) {
    const apiKey = process.env.ORS_API_KEY;
    
    // Fallback if API key is not provided (User should add this to .env)
    if (!apiKey) {
      console.warn('ORS_API_KEY missing in .env. Falling back to mock data.');
      return this.getMockRoute(start, end);
    }

    try {
      const response = await axios.post(
        this.baseUrl,
        {
          coordinates: [start, end],
          preference: 'fastest',
          units: 'km',
          geometry: true,
          geometry_format: 'geojson',
          instructions: false, // Optional: set to true if turn-by-turn needed
          alternative_routes: {
            target_count: 2,
            weight_factor: 1.4
          }
        },
        {
          headers: {
            'Authorization': apiKey,
            'Content-Type': 'application/json'
          }
        }
      );

      // Map response to our internal format
      return response.data.routes.map(r => ({
        distance: r.summary.distance, // in km
        duration: r.summary.duration, // in seconds
        geometry: r.geometry,         // Polyline format
        bbox: r.bbox,                 // Map bounds
        weightedScore: 0              // Placeholder for safety score engine
      }));
    } catch (error) {
      const errorMsg = error.response?.data?.error || error.message;
      console.error('OpenRouteService API error:', errorMsg);
      
      // Fallback on limit or error
      return this.getMockRoute(start, end);
    }
  }

  /**
   * Fallback mock route for testing when API key is missing.
   */
  getMockRoute(start, end) {
    return [{
      distance: 1.5,
      duration: 300,
      geometry: '', 
      mock: true,
      message: 'This is a mock route. Please provide ORS_API_KEY in .env for real data.'
    }];
  }
}

module.exports = new RouteService();
