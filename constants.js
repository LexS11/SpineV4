function randomBetween(min, max)
{
    return Math.random() * (max - min) + min;
}

function getDistanceNoSqrt(x1, y1, x2, y2) 
{
    let dx = x2 - x1;
    let dy = y2 - y1;
    return dx * dx + dy * dy;
}