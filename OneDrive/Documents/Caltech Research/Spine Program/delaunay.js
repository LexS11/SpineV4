// Calculates the circumcircle of three points
function getCircumcircle(p1, p2, p3)
{
    let ax = p1.x, ay = p1.y;
    let bx = p2.x, by = p2.y;
    let cx = p3.x, cy = p3.y;

    // Calculate the determinant
    let d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(d) < 0.000001)
    {
        return null; // Avoid division by zero if points are flat/collinear
    }

    let ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d;
    let uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d;

    let r2 = (ux - ax) * (ux - ax) + (uy - ay) * (uy - ay);

    return { x: ux, y: uy, r2: r2 };
}

// Checks if a triplet of points forms a valid Delaunay Triangle
function isDelaunayTriangle(i, j, k)
{
    let p1 = voronoiPoints[i].point;
    let p2 = voronoiPoints[j].point;
    let p3 = voronoiPoints[k].point;

    let circle = getCircumcircle(p1, p2, p3);
    if (!circle) return false;

    // Look at every other point to see if it is inside this circle
    for (let m = 0; m < voronoiPoints.length; m++)
    {
        if (m === i || m === j || m === k)
            {
                continue;
            }

        let pm = voronoiPoints[m].point;
        let dist2 = (pm.x - circle.x) * (pm.x - circle.x) + (pm.y - circle.y) * (pm.y - circle.y);
        
        // If another point is inside the circle, it is not a valid Delaunay triangle
        if (dist2 < circle.r2 - 0.01)
        { 
            return false; 
        }
    }
    return true;
}

// Renders the triangulation web and initiates edge labeling
function drawDelaunay()
{
    ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
    ctx.lineWidth = 1.5;

    // A set to keep track of edges so we do not print the distance labels twice
    let drawnEdges = new Set();

    for (let i = 0; i < voronoiPoints.length; i++)
    {
        for (let j = i + 1; j < voronoiPoints.length; j++)
        {
            for (let k = j + 1; k < voronoiPoints.length; k++)
            {
                if (isDelaunayTriangle(i, j, k))
                {
                    let p1 = voronoiPoints[i].point;
                    let p2 = voronoiPoints[j].point;
                    let p3 = voronoiPoints[k].point;

                    // 1. Draw the lines of the triangle
                    ctx.beginPath();
                    ctx.moveTo(p1.x, p1.y);
                    ctx.lineTo(p2.x, p2.y);
                    ctx.lineTo(p3.x, p3.y);
                    ctx.closePath();
                    ctx.stroke();

                    // 2. Draw the distance labels for all three edges of this triangle
                    drawEdgeLength(p1, p2, drawnEdges);
                    drawEdgeLength(p2, p3, drawnEdges);
                    drawEdgeLength(p3, p1, drawnEdges);
                }
            }
        }
    }
}

// Calculates and prints the distance text on top of the edge midpoint
function drawEdgeLength(p1, p2, drawnEdges)
{
    // Generate a unique key for this edge to avoid duplicate labels
    let edgeKey = [p1.x, p1.y, p2.x, p2.y].sort().join(",");
    if (drawnEdges.has(edgeKey))
    {
        return;
    }
    drawnEdges.add(edgeKey);

    // Calculate actual Euclidean distance
    let dx = pA.point.x - pB.point.x;
    let dy = pA.point.y - pB.point.y;
    let distance = Math.sqrt(dx * dx + dy * dy);;

    // Calculate exact geometric midpoint
    let midX = (p1.x + p2.x) / 2;
    let midY = (p1.y + p2.y) / 2;

    ctx.save();

    // Configure text options
    ctx.font = "10px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    let labelText = distance.toFixed(2); 

    ctx.fillStyle = "#000000";
    ctx.fillText(labelText, midX, midY);

    ctx.restore();
}