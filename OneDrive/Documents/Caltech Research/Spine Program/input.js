// Variable to keep track of which point is currently being hovered over
let hoveredPoint = null;

window.addEventListener("load", () => {
    const csvFileInput = document.getElementById('mainCsvFile');
    
    if (csvFileInput) {
        csvFileInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = function(evt) {
                // Call the unified parser we updated in Step 1!
                parseAndLoadGalaxyCSV(evt.target.result);
            };
            reader.readAsText(file);
        });

    // Track mouse movement
    theCanvas.addEventListener("mousemove", (event) => {
        const rect = theCanvas.getBoundingClientRect();
        
        // Calculate mouse position relative to the canvas origin (0,0)
        let mouseX = event.clientX - rect.left;
        let mouseY = event.clientY - rect.top;

        let closest = getClosestVoronoiPoint(mouseX, mouseY);

        if (closest) {
            let dist = getDistanceNoSqrt(mouseX, mouseY, closest.point.x, closest.point.y);
            
            if (dist < 400) { 
                if (hoveredPoint !== closest) {
                    hoveredPoint = closest;
                    tesselate();
                }
            } else {
                if (hoveredPoint !== null) {
                    hoveredPoint = null;
                    tesselate();
                }
            }
        }
    });

    theCanvas.addEventListener("click", (event) => {
        const rect = theCanvas.getBoundingClientRect();
        let mouseX = event.clientX - rect.left;
        let mouseY = event.clientY - rect.top;

        let closest = getClosestVoronoiPoint(mouseX, mouseY);
        let clickDistanceThreshold = 400; // 20 pixels squared

        // If they click right on top of a point
        if (closest && getDistanceNoSqrt(mouseX, mouseY, closest.point.x, closest.point.y) < clickDistanceThreshold) {
            
            if (closest.isSelected) {
                closest.isSelected = false; // Toggle off if clicked again
            } else {
                voronoiPoints.forEach(p => p.isSelected = false); // Clear others
                closest.isSelected = true; // Select this one
            }
            
        } else {
            // Clicked empty space? Clear all selections.
            voronoiPoints.forEach(p => p.isSelected = false);
        }

        // Redraw immediately to show either the selection or the clearance
        tesselate();
    });

    // Clear the glow if the mouse leaves the canvas entirely
    theCanvas.addEventListener("mouseleave", () => {
        hoveredPoint = null;
        tesselate();
    });

    //Check for keyboard presses to assign start or end status
    window.addEventListener("keydown", (event) => {
        // Find if there is a currently selected point
        let selectedPoint = voronoiPoints.find(p => p.isSelected);

        // If no point is selected, do nothing
        if (!selectedPoint) return;

        const key = event.key.toLowerCase();

        if (key === 's')
        {
            voronoiPoints.forEach(p => p.isStart = false);
            
            selectedPoint.isStart = true;
            selectedPoint.isEnd = false; 
            
            selectedPoint.isSelected = false;
            
            tesselate();
        } 
        else if (key === 'e')
        {
            voronoiPoints.forEach(p => p.isEnd = false);
            
            selectedPoint.isEnd = true;
            selectedPoint.isStart = false;
            
            selectedPoint.isSelected = false;
            
            tesselate();
        }
    });
});