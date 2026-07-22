//CONSTANTS
var GAP = 2;


//Generate the random voronoi points
var ctx;
var width, height;


var numPoints = 300;
var voronoiPoints = [];


window.addEventListener("load", (event) => {
    let theCanvas = document.getElementById("aCanvas");
    resizeCanvas(theCanvas, false);
    width = theCanvas.width;
    height = theCanvas.height;


    ctx = theCanvas.getContext("2d");
    ctx.lineWidth = 0.5;


    for (let i = 0; i < numPoints; i++)
    {
        voronoiPoints.push(
            new VoronoiPoint(
                new Point(randomBetween(5, width-4),
                randomBetween(5, height-5))
            )
        );
    }


    tesselate();
});


function tesselate()
{
    // Clear canvas to white
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.fill();


    // Loop through every pixel column
    for (let x = 0; x < width; x += GAP)
    {
        // Loop through every pixel row
        for (let y = 0; y < height; y += GAP) // Fixed: width changed to height
        {
            let closestVPoint = getClosestVoronoiPoint(x, y);


            if (closestVPoint) {
                ctx.fillStyle = closestVPoint.clr;
                ctx.beginPath();
                ctx.arc(x, y, GAP, 0, Constants.TWO_PI, true);
                ctx.fill();
            }
        }
    }

    drawDelaunay();
    drawShortestPath();


    // Draw the black anchor points on top
    ctx.fillStyle = "#000000";
    voronoiPoints.forEach(vPnt => {
        ctx.beginPath();

        ctx.arc(p.point.x, p.point.y, 5, 0, Math.PI * 2); 
        ctx.fillStyle = p.clr;
        ctx.fill();
        ctx.stroke();

        if (vPnt.isStart)
        {
            ctx.fillStyle = "#0000FF"; // Blue
            ctx.arc(vPnt.point.x, vPnt.point.y, 4, 0, Constants.TWO_PI, true);
        } 
        else if (vPnt.isEnd)
        {
            ctx.fillStyle = "#800080"; // Purple
            ctx.arc(vPnt.point.x, vPnt.point.y, 4, 0, Constants.TWO_PI, true);
        }
        else if (vPnt.isSelected)
        {
            // Selected Point: Bright Green and slightly larger
            ctx.fillStyle = "#00FF00"; 
            ctx.arc(vPnt.point.x, vPnt.point.y, 4, 0, Constants.TWO_PI, true);
        }
        else if (typeof hoveredPoint !== 'undefined' && hoveredPoint === vPnt)
        {
            // Hovered Point: Red
            ctx.fillStyle = "#FF0000"; 
            ctx.arc(vPnt.point.x, vPnt.point.y, 4, 0, Constants.TWO_PI, true);
        }
        else
        {
            // Normal Point: Black
            ctx.fillStyle = "#000000"; 
            ctx.arc(vPnt.point.x, vPnt.point.y, 4, 0, Constants.TWO_PI, true);
        }
        ctx.fill();
    });
}


function getClosestVoronoiPoint(x, y)
{
    let closest = undefined;
    let closestDistance = Number.MAX_SAFE_INTEGER;


    voronoiPoints.forEach(vPnt => {
        var dist = getDistanceNoSqrt(x, y, vPnt.point.x, vPnt.point.y);
        if (dist < closestDistance)
        {
            closest = vPnt;
            closestDistance = dist;
        }
    });
   
    return closest;
}