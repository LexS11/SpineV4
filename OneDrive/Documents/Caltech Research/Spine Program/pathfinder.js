// Finds the shortest path using Dijkstra's Algorithm and draws it on the canvas
function drawShortestPath() {
    try {
        if (typeof voronoiPoints === 'undefined' || !voronoiPoints) return;
        
        // Find the designated Start (Blue) and End (Purple) points
        let startNode = voronoiPoints.find(p => p.isStart);
        let endNode = voronoiPoints.find(p => p.isEnd);

        // Don't calculate or draw unless BOTH points exist
        if (!startNode || !endNode) return;

        // Build the physical path network
        let graph = buildGraphFromTriangulation();
        if (!graph) return;

        // Run Dijkstra's Algorithm
        let path = runDijkstra(graph, startNode, endNode);

        // Draw the path line
        if (path && path.length > 1) {
            ctx.save();
            ctx.strokeStyle = "#FF8C00"; // Thick glowing orange path
            ctx.lineWidth = 5;
            ctx.lineJoin = "round";
            ctx.lineCap = "round";

            ctx.beginPath();
            ctx.moveTo(path[0].point.x, path[0].point.y);
            for (let i = 1; i < path.length; i++) {
                ctx.lineTo(path[i].point.x, path[i].point.y);
            }
            ctx.stroke();
            ctx.restore();
        }
    } catch (error) {
        console.error("Pathfinding visualizer safely bypassed an error:", error);
    }
}

// Builds a clean connection map from Delaunay Triangles using exact object references
function buildGraphFromTriangulation() {
    let graph = new Map();
    voronoiPoints.forEach(p => graph.set(p, []));

    function addEdge(pA, pB) {
        if (!pA || !pB) return;
        let listA = graph.get(pA);
        if (listA && !listA.includes(pB)) listA.push(pB);
        let listB = graph.get(pB);
        if (listB && !listB.includes(pA)) listB.push(pA);
    }

    // Safely check what Delaunay function exists in your scope
    let checkFn = typeof isDelaunayTriangle === 'function' ? isDelaunayTriangle : 
                  (typeof isDelauneyTriangle === 'function' ? isDelauneyTriangle : null);

    if (!checkFn) {
        console.error("Could not locate a Delaunay validator function in your scripts!");
        return null;
    }

    // Traverse every triplet to map edges
    for (let i = 0; i < voronoiPoints.length; i++) {
        for (let j = i + 1; j < voronoiPoints.length; j++) {
            for (let k = j + 1; k < voronoiPoints.length; k++) {
                
                // SAFEST WAY: Try evaluating via index first. If that fails, evaluate by object reference.
                let isValid = false;
                try {
                    isValid = checkFn(i, j, k);
                } catch (e) {
                    try {
                        isValid = checkFn(voronoiPoints[i], voronoiPoints[j], voronoiPoints[k]);
                    } catch (innerErr) {
                        isValid = false;
                    }
                }

                if (isValid) {
                    addEdge(voronoiPoints[i], voronoiPoints[j]);
                    addEdge(voronoiPoints[j], voronoiPoints[k]);
                    addEdge(voronoiPoints[k], voronoiPoints[i]);
                }
            }
        }
    }
    return graph;
}

// Standard Dijkstra's Algorithm using Map keys
function runDijkstra(graph, start, end) {
    let distances = new Map();
    let previous = new Map();
    let unvisited = new Set(voronoiPoints);

    voronoiPoints.forEach(p => {
        distances.set(p, Infinity);
        previous.set(p, null);
    });
    distances.set(start, 0);

    while (unvisited.size > 0) {
        let current = null;
        let minDistance = Infinity;
        
        unvisited.forEach(node => {
            if (distances.get(node) < minDistance) {
                minDistance = distances.get(node);
                current = node;
            }
        });

        if (current === null || distances.get(current) === Infinity) break;
        if (current === end) break;

        unvisited.delete(current);

        let neighbors = graph.get(current) || [];
        neighbors.forEach(neighbor => {
            if (unvisited.has(neighbor)) {
                let dx = neighbor.point.x - current.point.x;
                let dy = neighbor.point.y - current.point.y;
                let weight = Math.sqrt(dx * dx + dy * dy);

                let alt = distances.get(current) + weight;
                if (alt < distances.get(neighbor)) {
                    distances.set(neighbor, alt);
                    previous.set(neighbor, current);
                }
            }
        });
    }

    let path = [];
    let curr = end;
    while (curr !== null) {
        path.unshift(curr);
        curr = previous.get(curr);
    }

    if (path[0] !== start) return null;
    return path;
}