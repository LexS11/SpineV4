var edgeFrequencyMap = new Map(); 
var sampledPenalties = [];       
var allRunPaths = [];            
var totalSimulationRuns = 0;

function randomGaussian(mean = 15.0, stdDev = 4.0)
{
    let u1 = Math.random();
    let u2 = Math.random();
    while (u1 === 0) u1 = Math.random(); 

    let z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return Math.max(0.01, mean + z0 * stdDev);
}


function getNodePenalty(node)
{
    if (!node.cellPolygons || node.cellPolygons.length < 3) return 1.0;

    let area = 0;
    let pts = node.cellPolygons;
    for (let i = 0; i < pts.length; i++)
    {
        let j = (i + 1) % pts.length;
        area += pts[i].x * pts[j].y;
        area -= pts[j].x * pts[i].y;
    }
    return Math.abs(area) / 2.0;
}

function heuristic(nodeA, nodeB)
{
    let dx = nodeA.point.x - nodeB.point.x;
    let dy = nodeA.point.y - nodeB.point.y;
    return Math.sqrt(dx * dx + dy * dy);
}


function findPathAStar(startNode, endNode, penaltyWeight = 15.0)
{
    let openSet = [startNode];
    let cameFrom = new Map();
    let gScore = new Map();
    let fScore = new Map();

    let allAreas = voronoiPoints.map(p => getNodePenalty(p)).sort((a, b) => a - b);
    let maxArea = allAreas.length > 0 ? (allAreas[Math.floor(allAreas.length * 0.90)] || 1.0) : 1.0;

    voronoiPoints.forEach(p => {
        gScore.set(p, Infinity);
        fScore.set(p, Infinity);
    });

    gScore.set(startNode, 0);
    fScore.set(startNode, heuristic(startNode, endNode));

    const penaltyPower = 1.8;

    while (openSet.length > 0)
    {
        openSet.sort((a, b) => fScore.get(a) - fScore.get(b));
        let current = openSet.shift();

        if (current === endNode)
        {
            let path = [current];
            while (cameFrom.has(current))
            {
                current = cameFrom.get(current);
                path.unshift(current);
            }
            return path;
        }

        if (!current.neighbors) continue;

        for (let neighbor of current.neighbors)
        {
            let baseDistance = heuristic(current, neighbor);
            let normalizedPenalty = Math.min(1.0, getNodePenalty(neighbor) / maxArea);

            let voidMultiplier = 1.0 + (penaltyWeight * Math.pow(normalizedPenalty, penaltyPower));
            let stepCost = baseDistance * voidMultiplier;
            let tentativeG = gScore.get(current) + stepCost;

            if (tentativeG < gScore.get(neighbor))
            {
                cameFrom.set(neighbor, current);
                gScore.set(neighbor, tentativeG);
                gScore.set(neighbor, tentativeG + heuristic(neighbor, endNode));

                if (!openSet.includes(neighbor))
                {
                    openSet.push(neighbor);
                }
            }
        }
    }

    return null;
}

function getEdgeKey(nodeA, nodeB)
{
    let idA = nodeA.id !== undefined ? nodeA.id : `${nodeA.point.x}_${nodeA.point.y}`;
    let idB = nodeB.id !== undefined ? nodeB.id : `${nodeB.point.x}_${nodeB.point.y}`;
    return idA < idB ? `${idA}-${idB}` : `${idB}-${idA}`;
}

function computeAllPaths()
{
    allRunPaths = [];
    let startNodes = voronoiPoints.filter(p => p.isStart);
    let endNodes = voronoiPoints.filter(p => p.isEnd);

    if (startNodes.length === 0 || endNodes.length === 0) return;

    let penaltyInput = document.getElementById('penaltyWeight');
    let penaltyWeight = penaltyInput ? parseFloat(penaltyInput.value) : 15.0;

    startNodes.forEach(start => {
        let targetEnd = endNodes[0];
        let minDist = Infinity;
        endNodes.forEach(end => {
            let d = heuristic(start, end);
            if (d < minDist) { minDist = d; targetEnd = end; }
        });

        let path = findPathAStar(start, targetEnd, penaltyWeight);
        if (path) allRunPaths.push(path);
    });
}


function runMonteCarloSimulation()
{
    let startNodes = voronoiPoints.filter(p => p.isStart);
    let endNodes = voronoiPoints.filter(p => p.isEnd);

    if (startNodes.length === 0 || endNodes.length === 0)
    {
        alert("Please select at least one Start (blue) and End (purple) point first.");
        return;
    }

    let mean = parseFloat(document.getElementById('penaltyWeight').value) || 15.0;
    let sigma = parseFloat(document.getElementById('inputSigma').value) || 4.0;
    let numRuns = parseInt(document.getElementById('inputNumRuns').value) || 1000;

    edgeFrequencyMap.clear();
    sampledPenalties = [];
    allRunPaths = [];
    totalSimulationRuns = numRuns;

    let status = document.getElementById('status');
    if (status) status.textContent = `Running ${numRuns} iterations (μ=${mean}, σ=${sigma})...`;

    for (let r = 0; r < numRuns; r++)
    {
        let weight = randomGaussian(mean, sigma);
        sampledPenalties.push(weight);

        startNodes.forEach(start => {
            let targetEnd = endNodes[0];
            let minDist = Infinity;

            endNodes.forEach(end => {
                let d = heuristic(start, end);
                if (d < minDist) { minDist = d; targetEnd = end; }
            });

            let path = findPathAStar(start, targetEnd, weight);
            if (path) {
                allRunPaths.push(path);

                for (let i = 0; i < path.length - 1; i++)
                {
                    let edgeKey = getEdgeKey(path[i], path[i + 1]);
                    let record = edgeFrequencyMap.get(edgeKey) || { 
                        count: 0, 
                        nodeA: path[i], 
                        nodeB: path[i + 1] 
                    };
                    record.count++;
                    edgeFrequencyMap.set(edgeKey, record);
                }
            }
        });
    }

    if (status)
    {
        status.textContent = `Simulation complete (${numRuns} runs). Rendering smooth center-of-mass spines!`;
    }

    renderHistogram();

    if (typeof tesselate === 'function')
    {
        tesselate();
    }
}

function smoothWaypoints(points, iterations = 2)
{
    if (!points || points.length < 3) return points;

    let smoothed = [...points];

    for (let iter = 0; iter < iterations; iter++)
    {
        let next = [smoothed[0]]; // Fix start anchor

        for (let i = 1; i < smoothed.length - 1; i++)
        {
            let prev = smoothed[i - 1];
            let curr = smoothed[i];
            let fwd = smoothed[i + 1];

            next.push({
                x: 0.25 * prev.x + 0.5 * curr.x + 0.25 * fwd.x,
                y: 0.25 * prev.y + 0.5 * curr.y + 0.25 * fwd.y,
                ra: 0.25 * (prev.ra || 0) + 0.5 * (curr.ra || 0) + 0.25 * (fwd.ra || 0),
                dec: 0.25 * (prev.dec || 0) + 0.5 * (curr.dec || 0) + 0.25 * (fwd.dec || 0)
            });
        }

        next.push(smoothed[smoothed.length - 1]);
        smoothed = next;
    }

    return smoothed;
}


function getSectionalCentroidWaypoints(numBins = 10)
{
    let startNodes = voronoiPoints.filter(p => p.isStart);
    let endNodes = voronoiPoints.filter(p => p.isEnd);

    if (startNodes.length === 0 || endNodes.length === 0 || edgeFrequencyMap.size === 0) return null;

    let Sx = startNodes.reduce((sum, n) => sum + n.point.x, 0) / startNodes.length;
    let Sy = startNodes.reduce((sum, n) => sum + n.point.y, 0) / startNodes.length;
    let Sra = startNodes.reduce((sum, n) => sum + (n.ra !== undefined ? n.ra : 0), 0) / startNodes.length;
    let Sdec = startNodes.reduce((sum, n) => sum + (n.dec !== undefined ? n.dec : 0), 0) / startNodes.length;

    let Ex = endNodes.reduce((sum, n) => sum + n.point.x, 0) / endNodes.length;
    let Ey = endNodes.reduce((sum, n) => sum + n.point.y, 0) / endNodes.length;
    let Era = endNodes.reduce((sum, n) => sum + (n.ra !== undefined ? n.ra : 0), 0) / endNodes.length;
    let Edec = endNodes.reduce((sum, n) => sum + (n.dec !== undefined ? n.dec : 0), 0) / endNodes.length;

    let dx = Ex - Sx, dy = Ey - Sy;
    let distSq = dx * dx + dy * dy;

    if (distSq === 0) return null;

    let bins = Array.from({ length: numBins }, () => ({ sumX: 0, sumY: 0, sumRA: 0, sumDec: 0, totalWeight: 0 }));

    edgeFrequencyMap.forEach((data) => {
        let midX = (data.nodeA.point.x + data.nodeB.point.x) / 2.0;
        let midY = (data.nodeA.point.y + data.nodeB.point.y) / 2.0;
        let weight = data.count;

        let midRA = ((data.nodeA.ra !== undefined ? data.nodeA.ra : 0) + (data.nodeB.ra !== undefined ? data.nodeB.ra : 0)) / 2.0;
        let midDec = ((data.nodeA.dec !== undefined ? data.nodeA.dec : 0) + (data.nodeB.dec !== undefined ? data.nodeB.dec : 0)) / 2.0;

        let proj = ((midX - Sx) * dx + (midY - Sy) * dy) / distSq;

        if (proj >= 0 && proj <= 1)
        {
            let binIdx = Math.min(numBins - 1, Math.floor(proj * numBins));
            bins[binIdx].sumX += midX * weight;
            bins[binIdx].sumY += midY * weight;
            bins[binIdx].sumRA += midRA * weight;
            bins[binIdx].sumDec += midDec * weight;
            bins[binIdx].totalWeight += weight;
        }
    });

    let rawWaypoints = [{ x: Sx, y: Sy, ra: Sra, dec: Sdec }];

    for (let i = 0; i < numBins; i++)
    {
        if (bins[i].totalWeight > 0)
        {
            rawWaypoints.push({
                x: bins[i].sumX / bins[i].totalWeight,
                y: bins[i].sumY / bins[i].totalWeight,
                ra: bins[i].sumRA / bins[i].totalWeight,
                dec: bins[i].sumDec / bins[i].totalWeight
            });
        }
    }

    rawWaypoints.push({ x: Ex, y: Ey, ra: Era, dec: Edec });

    return smoothWaypoints(rawWaypoints, 2);
}


function drawShortestPath()
{
    let canvas = document.getElementById('aCanvas');
    if (!canvas) return;
    let ctx = canvas.getContext('2d');

    if (edgeFrequencyMap.size === 0 || totalSimulationRuns === 0)
    {
        computeAllPaths();
        if (allRunPaths.length === 0) return;

        ctx.lineWidth = 3;
        ctx.strokeStyle = "#ff0055";
        let path = allRunPaths[0];
        ctx.beginPath();
        ctx.moveTo(path[0].point.x, path[0].point.y);
        for (let i = 1; i < path.length; i++) {
            ctx.lineTo(path[i].point.x, path[i].point.y);
        }
        ctx.stroke();
        return;
    }

    edgeFrequencyMap.forEach((data) => {
        let freqRatio = data.count / totalSimulationRuns;

        ctx.beginPath();
        ctx.moveTo(data.nodeA.point.x, data.nodeA.point.y);
        ctx.lineTo(data.nodeB.point.x, data.nodeB.point.y);

        let alpha = Math.pow(freqRatio, 0.5); 
        ctx.lineWidth = 0.5 + freqRatio * 5.0; 
        
        ctx.strokeStyle = `rgba(180, 0, 60, ${Math.max(0.05, alpha)})`;
        ctx.stroke();
    });

    drawSmoothSplineFromPoints(ctx, getSectionalCentroidWaypoints(12), "#00ff66", 2.5, 6);
    drawSmoothSplineFromPoints(ctx, getSectionalCentroidWaypoints(6),  "#00aaff", 4.5, 12);
}

function drawSmoothSplineFromPoints(ctx, points, color, width, shadowBlur)
{
    if (!points || points.length < 3) return;

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    const numSubSegments = 24;

    for (let i = 0; i < points.length - 1; i++)
    {
        let p0 = i > 0 ? points[i - 1] : points[i];
        let p1 = points[i];
        let p2 = points[i + 1];
        let p3 = i < points.length - 2 ? points[i + 2] : p2;

        for (let t = 0; t <= 1; t += 1 / numSubSegments)
        {
            let t2 = t * t;
            let t3 = t2 * t;

            let x = 0.5 * ((2 * p1.x) +
                (-p0.x + p2.x) * t +
                (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
                (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);

            let y = 0.5 * ((2 * p1.y) +
                (-p0.y + p2.y) * t +
                (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
                (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);

            ctx.lineTo(x, y);
        }
    }

    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = shadowBlur;
    ctx.stroke();
    ctx.shadowBlur = 0;
}

function renderHistogram()
{
    let canvas = document.getElementById('histogramCanvas');
    if (!canvas || !sampledPenalties || sampledPenalties.length === 0) return;

    let ctx = canvas.getContext('2d');

    canvas.width = canvas.clientWidth || 280;
    canvas.height = canvas.clientHeight || 220;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const numBins = 25;
    const minVal = 1.0;
    const maxVal = 50.0;
    const binWidth = (maxVal - minVal) / numBins;
    let bins = new Array(numBins).fill(0);

    sampledPenalties.forEach(val => {
        let binIdx = Math.floor((val - minVal) / binWidth);
        if (binIdx >= 0 && binIdx < numBins) {
            bins[binIdx]++;
        }
    });

    let maxBinCount = Math.max(...bins, 1);
    let barWidth = canvas.width / numBins;

    bins.forEach((count, i) => {
        let barHeight = (count / maxBinCount) * (canvas.height - 35);
        let x = i * barWidth;
        let y = canvas.height - barHeight - 20;

        ctx.fillStyle = '#00e5ff';
        ctx.fillRect(x, y, Math.max(1, barWidth - 1), barHeight);
    });

    ctx.strokeStyle = '#555555';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, canvas.height - 20);
    ctx.lineTo(canvas.width, canvas.height - 20);
    ctx.stroke();

    ctx.fillStyle = '#aaaaaa';
    ctx.font = '10px monospace';
    ctx.fillText(`${minVal.toFixed(1)}`, 5, canvas.height - 5);
    let mean = document.getElementById('penaltyWeight') ? document.getElementById('penaltyWeight').value : "15.0";
    ctx.fillText(`μ = ${mean}`, canvas.width / 2 - 20, canvas.height - 5);
    ctx.fillText(`${maxVal.toFixed(1)}`, canvas.width - 30, canvas.height - 5);
}

function exportSpineDataJSON()
{
    let waypoints = getSectionalCentroidWaypoints(6);
    if (!waypoints || waypoints.length < 3) {
        alert("No simulation/spine data to export. Run Monte Carlo simulation first.");
        return;
    }

    let csvRows = [];
    csvRows.push(["point_index", "ra", "dec", "x", "y"].join(","));

    let pointIndex = 0;
    const numSubSegments = 24;

   
    for (let i = 0; i < waypoints.length - 1; i++)
    {
        let p0 = i > 0 ? waypoints[i - 1] : waypoints[i];
        let p1 = waypoints[i];
        let p2 = waypoints[i + 1];
        let p3 = i < waypoints.length - 2 ? waypoints[i + 2] : p2;

        for (let t = 0; t <= 1; t += 1 / numSubSegments)
        {
            if (i > 0 && t === 0) continue;

            let t2 = t * t;
            let t3 = t2 * t;

            let x = 0.5 * ((2 * p1.x) +
                (-p0.x + p2.x) * t +
                (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
                (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);

            let y = 0.5 * ((2 * p1.y) +
                (-p0.y + p2.y) * t +
                (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
                (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);

            let ra = 0.5 * ((2 * (p1.ra ?? 0)) +
                (-(p0.ra ?? 0) + (p2.ra ?? 0)) * t +
                (2 * (p0.ra ?? 0) - 5 * (p1.ra ?? 0) + 4 * (p2.ra ?? 0) - (p3.ra ?? 0)) * t2 +
                (-(p0.ra ?? 0) + 3 * (p1.ra ?? 0) - 3 * (p2.ra ?? 0) + (p3.ra ?? 0)) * t3);

            let dec = 0.5 * ((2 * (p1.dec ?? 0)) +
                (-(p0.dec ?? 0) + (p2.dec ?? 0)) * t +
                (2 * (p0.dec ?? 0) - 5 * (p1.dec ?? 0) + 4 * (p2.dec ?? 0) - (p3.dec ?? 0)) * t2 +
                (-(p0.dec ?? 0) + 3 * (p1.dec ?? 0) - 3 * (p2.dec ?? 0) + (p3.dec ?? 0)) * t3);

            csvRows.push([
                pointIndex++,
                ra.toFixed(6),
                dec.toFixed(6),
                x.toFixed(2),
                y.toFixed(2)
            ].join(","));
        }
    }

    let csvString = csvRows.join("\n");
    let blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
    let url = URL.createObjectURL(blob);

    let downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", url);
    downloadAnchor.setAttribute("download", "blue_spine_path_ra_dec.csv");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    URL.revokeObjectURL(url);
}