class HeatmapService {
  /**
   * Aggregates risk data for heatmap rendering
   * @param {Array} reports (From DB)
   * @param {Array} simulatedCrime (Mocked)
   */
  getHeatmapData(reports, simulatedCrime = []) {
    const data = [];

    // Process user reports
    reports.forEach(report => {
      data.push([
        report.location.lat,
        report.location.lng,
        0.5 // Default intensity for a report
      ]);
    });

    // Process simulated crime data
    simulatedCrime.forEach(crime => {
      data.push([
        crime.location.lat,
        crime.location.lng,
        crime.severity / 10 // Intensity based on severity
      ]);
    });

    return data;
  }

  generateSimulatedCrime(centerLat, centerLng, count = 10) {
    const crimes = [];
    for (let i = 0; i < count; i++) {
        crimes.push({
            location: {
                lat: centerLat + (Math.random() - 0.5) * 0.05,
                lng: centerLng + (Math.random() - 0.5) * 0.05,
            },
            severity: Math.floor(Math.random() * 10) + 1
        });
    }
    return crimes;
  }
}

module.exports = new HeatmapService();
