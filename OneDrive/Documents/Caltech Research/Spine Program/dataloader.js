// This function will be triggered by your upload button in the main program
function parseAndLoadGalaxyCSV(csvText) {
    const lines = csvText.split('\n');
    let rawData = [];

    // 1. Parse lines and columns
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const cols = line.split(',');
        
        // Skip header row safely
        if (i === 0 && (isNaN(cols[0]) || isNaN(cols[1]))) continue;

        const ra = parseFloat(cols[0]);
        const dec = parseFloat(cols[1]);

        if (!isNaN(ra) && !isNaN(dec)) {
            rawData.push({ ra, dec });
        }
    }

    if (rawData.length === 0) {
        console.error("Error: No valid coordinate rows found in this file.");
        return;
    }

    // 2. Find exact bounding boxes for auto-scaling
    const minRa = Math.min(...rawData.map(g => g.ra));
    const maxRa = Math.max(...rawData.map(g => g.ra));
    const minDec = Math.min(...rawData.map(g => g.dec));
    const maxDec = Math.max(...rawData.map(g => g.dec));

    const raRange = (maxRa - minRa) || 1;
    const decRange = (maxDec - minDec) || 1;

    // Grab your main project's canvas dimensions
    let mainCanvas = document.getElementById("aCanvas");
    const canvasWidth = mainCanvas.width;
    const canvasHeight = mainCanvas.height;
    const padding = 60; // Slightly larger padding for triangulation spacing

    // 3. Clear your global points array and populate it with structural VoronoiPoints
    // Note: voronoiPoints should already be declared globally in your main script system!
    voronoiPoints = [];

    rawData.forEach(galaxy => {
        // Apply your validated inverted astronomy scaling math!
        const x = padding + (1 - ((galaxy.ra - minRa) / raRange)) * (canvasWidth - padding * 2);
        const y = canvasHeight - padding - ((galaxy.dec - minDec) / decRange) * (canvasHeight - padding * 2);

        // Instantiate using your object format: new VoronoiPoint(x, y, originalRa, originalDec)
        voronoiPoints.push(new VoronoiPoint(x, y, galaxy.ra, galaxy.dec));
    });

    console.log(`Successfully ingested and scaled ${voronoiPoints.length} galaxies!`);

    // 4. Trigger your triangulation and rendering loops automatically!
    if (typeof tesselate === 'function') {
        tesselate();
    }
}