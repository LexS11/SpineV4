// Get DOM element references
const canvas = document.getElementById('plotCanvas');
const ctx = canvas.getContext('2d');
const fileInput = document.getElementById('csvFileInput');
const statusSpan = document.getElementById('status');
const infoDiv = document.getElementById('dataInfo');

// Draw an initial blank coordinate grid when the page opens
drawGrid();

// Event listener for uploading a local CSV file
fileInput.addEventListener('change', function(e)
{
    const file = e.target.files[0];
    if (!file) return;

    statusSpan.textContent = "Loading file...";
    
    // FileReader reads files loaded through the file input
    const reader = new FileReader();
    reader.onload = function(evt) {
        parseAndPlotCSV(evt.target.result, file.name);
    };
    reader.readAsText(file);
});

// Draws a clean background grid on the canvas space
function drawGrid()
{
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#222";
    ctx.lineWidth = 1;
    
    for (let x = 50; x < canvas.width; x += 100)
    {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    for (let y = 50; y < canvas.height; y += 100)
    {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
}

// Main logic to parse CSV data and render points
function parseAndPlotCSV(csvText, filename)
{
    const lines = csvText.split('\n');
    let rawData = [];

    for (let i = 0; i < lines.length; i++)
    {
        const line = lines[i].trim();
        if (!line) continue;

        const cols = line.split(',');
        
        // Skip header row if columns are labeled 'ra' or 'dec'
        if (i === 0 && (isNaN(cols[0]) || isNaN(cols[1]))) continue;

        const ra = parseFloat(cols[0]);
        const dec = parseFloat(cols[1]);

        if (!isNaN(ra) && !isNaN(dec))
        {
            rawData.push({ ra, dec });
        }
    }

    if (rawData.length === 0) {
        statusSpan.textContent = "Error: No valid data coordinates.";
        return;
    }

    // Find bounding box (min/max astronomical coordinates)
    const minRa = Math.min(...rawData.map(g => g.ra));
    const maxRa = Math.max(...rawData.map(g => g.ra));
    const minDec = Math.min(...rawData.map(g => g.dec));
    const maxDec = Math.max(...rawData.map(g => g.dec));

    const raRange = (maxRa - minRa) || 1;
    const decRange = (maxDec - minDec) || 1;

    // Reset and clear background
    drawGrid();

    // 50px boundary padding so celestial points don't touch the canvas edges
    const padding = 50;

    rawData.forEach(galaxy => {
        // INVERTED RA: Subtract the fraction from 1 so larger RA values map to the left side
        const x = padding + (1 - ((galaxy.ra - minRa) / raRange)) * (canvas.width - padding * 2);

        const y = canvas.height - padding - ((galaxy.dec - minDec) / decRange) * (canvas.height - padding * 2);

        // Generate a random bright color for each individual point
        const r = Math.floor(Math.random() * 155) + 100;
        const g = Math.floor(Math.random() * 155) + 100;
        const b = Math.floor(Math.random() * 155) + 100;

        // Draw galaxy circle
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fill();
        
        // Sharp white outline to make it pop against the black space
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1;
        ctx.stroke();
    });

    // Update the UI readouts
    statusSpan.textContent = `Successfully plotted ${rawData.length} galaxies!`;
    infoDiv.innerHTML = `
        <strong>File:</strong> ${filename} <br>
        <strong>Coordinates boundaries:</strong> <br>
        RA Range: [${minRa.toFixed(4)}° to ${maxRa.toFixed(4)}°] | 
        Dec Range: [${minDec.toFixed(4)}° to ${maxDec.toFixed(4)}°]
    `;
}