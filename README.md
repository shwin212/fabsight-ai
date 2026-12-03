# FabSight AI

**Detect anomalies. Understand patterns. Guide process investigations.**

FabSight AI is a browser-based semiconductor wafer inspection and process-monitoring prototype. It converts die-level numerical measurements into a spatial wafer map, robust outlier screening, and machine-learning pattern classification. It is built for exploratory analysis, not production process control.

## Run locally

Download or clone this repository and open `index.html` in a modern browser. No API key, installation, or backend is needed. Alternatively, run `python -m http.server 8000` from this directory and open `http://localhost:8000`.

## Demo

1. Generate a synthetic wafer. Try **Edge ring**, **Scratch**, **Cluster**, **Center spot**, **Random**, and **Clean**.
2. Change defect intensity or the outlier cutoff.
3. Hover over the wafer map to inspect individual die measurements.
4. Compare the predicted pattern, neighbor agreement, and investigation hypotheses.
5. Download the JSON analysis report, or import a sample or custom CSV with the headers `x,y,value`.

## How it works

- The synthetic generator creates wafer geometries with controlled spatial perturbations and seeded measurement noise.
- The detector estimates center using the median and robust spread using 1.4826 times median absolute deviation. Measurements whose absolute robust z-score exceeds a configurable threshold are flagged.
- A seven-nearest-neighbor classifier learns from 108 labeled synthetic wafers. Features summarize defect prevalence, radial distribution, center and edge concentration, centroid, anisotropy, adjacency, and spatial spread.
- A transparent engineering knowledge table provides possible process causes and follow-up checks; it does **not** claim to identify the physical cause.
- All computations run locally in the browser; uploaded CSV files are not sent to a server.

## Data format

```csv
x,y,value
0,0,99.8
1,0,100.2
2,0,105.4
```

At least 25 unique coordinates spanning both axes are required, maximum 15,000. Coordinates may be numerical; regularly spaced die grids work best.

## Limitations

Training and demonstration data are simulated. Accuracy on real fab data has not been assessed. The pass rate is a screening statistic, not electrical yield. Neighbor agreement is not a calibrated probability. Physical diagnosis requires expert review and independent metrology. A high contamination fraction can skew robust baseline estimation. Thresholds other than the training cutoff (3 robust standard deviations) may affect classification.

## Tests

Run `node test.js` to exercise synthetic data generation, classification, parsing, and edge-case validation.

## Technology

HTML, CSS, JavaScript, Canvas, statistical anomaly detection, and k-nearest neighbors. No external library or service dependencies.
