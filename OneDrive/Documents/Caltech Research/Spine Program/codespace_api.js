//Check that it works
console.log("The codespace has loaded")


// 1. The missing Point class
class Point {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }
}

// 2. The missing random generator function
function randomBetween(min, max) {
    return Math.random() * (max - min) + min;
}

// 3. The missing canvas resizer function
function resizeCanvas(canvas, fullScreen = false) {
    if (fullScreen) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    // Keeps the default HTML dimensions if not fullscreen
}

// 4. The missing Constants object
const Constants = {
    TWO_PI: Math.PI * 2
};

function getDistanceNoSqrt(x1, y1, x2, y2)
{
    let dx = x2 - x1;
    let dy = y2 - y1;
    return (dx * dx) + (dy * dy);
}