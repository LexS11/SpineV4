import json
import sys
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.interpolate import make_interp_spline, splprep, BSpline


def compute_spine_make_interp(x_pts, y_pts, filter_sigma=1.5, num_samples=200, k=3):
    """
    Applies 1D Gaussian filtering to the waypoint coordinates to suppress 
    zig-zag spatial noise, then uses make_interp_spline to return a BSpline object.
    """
    x_arr = np.array(x_pts, dtype=float)
    y_arr = np.array(y_pts, dtype=float)

    if len(x_arr) < k + 1:
        return x_pts, y_pts

    x_smooth_pts = gaussian_filter1d(x_arr, sigma=filter_sigma)
    y_smooth_pts = gaussian_filter1d(y_arr, sigma=filter_sigma)

    points = np.column_stack([x_smooth_pts, y_smooth_pts])

    dists = np.linalg.norm(np.diff(points, axis=0), axis=1)
    u = np.insert(np.cumsum(dists), 0, 0)
    
    if u[-1] == 0:
        return x_pts, y_pts
    u /= u[-1]

    spl = make_interp_spline(u, points, k=k)


    u_fine = np.linspace(0, 1, num_samples)
    smooth_curve = spl(u_fine)  # Shape (num_samples, 2)

    return smooth_curve[:, 0].tolist(), smooth_curve[:, 1].tolist()


def compute_spine_fitpack(x_pts, y_pts, s=10.0, num_samples=200, k=3):
    """
    Uses splprep's smoothing penalty parameter 's' to eliminate zig-zags, 
    and wraps the resulting knots/coefficients tuple into a modern BSpline.
    """
    if len(x_pts) < k + 1:
        return x_pts, y_pts

    tck, _ = splprep([x_pts, y_pts], s=s, k=k)
    

    spl = BSpline(*tck)

    u_fine = np.linspace(0, 1, num_samples)
    smooth_curve = spl(u_fine)

    return smooth_curve[0].tolist(), smooth_curve[1].tolist()



def main():
    input_file = "filament_spine_probabilities.json"
    
    try:
        with open(input_file, "r") as f:
            data = json.load(f)
    except FileNotFoundError:
        print(f"Error: Could not find '{input_file}'. Generating demo trajectory...")
        # Fallback dummy waypoints for testing
        raw_x = [10.0, 25.0, 40.0, 55.0, 70.0, 85.0, 100.0]
        raw_y = [15.0, 45.0, 30.0, 60.0, 50.0, 80.0, 75.0]
        data = {"meta": {"demo": True}}
    else:
        raw_x, raw_y = [], []
        for edge in data.get("edges", []):
            mid_x = (edge["nodeA"]["ra"] + edge["nodeB"]["ra"]) / 2.0
            mid_y = (edge["nodeA"]["dec"] + edge["nodeB"]["dec"]) / 2.0
            raw_x.append(mid_x)
            raw_y.append(mid_y)

    if len(raw_x) == 0:
        print("No waypoints found to compute spline.")
        sys.exit(1)

    # Compute anti-zigzag spine using Method 1
    smooth_x, smooth_y = compute_spine_make_interp(
        raw_x, raw_y, filter_sigma=1.5, num_samples=200
    )

    output_data = {
        "meta": data.get("meta", {}),
        "scipy_spine": {
            "x": smooth_x,
            "y": smooth_y
        }
    }

    output_file = "scipy_spine_output.json"
    with open(output_file, "w") as f:
        json.dump(output_data, f, indent=2)

    print(f"Successfully processed {len(smooth_x)} points saved to '{output_file}'.")

if __name__ == "__main__":
    main()