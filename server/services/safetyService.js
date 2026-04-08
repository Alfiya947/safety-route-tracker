/**
 * Safety Score Calculation Service
 * 
 * Formula:
 * Safety Score = (lighting * 0.3) + (crowd * 0.25) - (crime * 0.3) + (timeFactor * 0.1) - (reports * 0.05)
 */

class SafetyService {
  /**
   * Calculates safety score for a given coordinate set
   * @param {Object} data 
   * @param {number} data.lighting (0-100)
   * @param {number} data.crowd (0-100)
   * @param {number} data.crime (0-100)
   * @param {number} data.reports (Count)
   * @param {string} data.time ('day' | 'night')
   * @returns {number} Score (0-100)
   */
  calculateScore(data) {
    const { lighting, crowd, crime, reports, time } = data;
    
    const timeFactor = time === 'day' ? 100 : 30;
    
    // Safety Score components
    const lightingComponent = lighting * 0.3;
    const crowdComponent = crowd * 0.25;
    const crimePenalty = crime * 0.3;
    const timeComponent = timeFactor * 0.1;
    const reportsPenalty = reports * 5; // Scaling reports to a 0.05 factor equivalent if reports are low count

    let score = lightingComponent + crowdComponent - crimePenalty + timeComponent - reportsPenalty;
    
    // Normalize to 0-100
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  getGrade(score) {
    if (score >= 80) return 'excellent';
    if (score >= 60) return 'safe';
    if (score >= 40) return 'medium';
    return 'dangerous';
  }
}

module.exports = new SafetyService();
