# Local preview and data checks

Run these commands from the explorer root.

The static site has no third-party runtime dependencies. From the explorer root, run `python -m http.server 8000 --bind 127.0.0.1`, then visit [the local preview](http://127.0.0.1:8000/).

To regenerate the snapshot, place the matching review checkout alongside this repository or pass its data directory as an argument to the builder. Python 3.10+ and Node.js are sufficient.

```sh
python tools/build_data.py
node tools/check.js
```

The builder validates the CSV inputs and writes `data/review-data.json`. The independent checks cover common-set means, rank order, calibration, tie handling, the published frontier and budget recommendations across nine scores and two timing statistics. GitHub Pages can serve this repository directly.

Run `node tools/figure.js` after rebuilding the JSON to refresh the Pareto chart in the project README.
