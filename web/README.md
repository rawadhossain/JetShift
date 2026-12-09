# JetShift website

The public story site for this project. A static Next.js site; every number on it comes from `src/data/results.json`, which is generated from the logs in `results/`.

## Run and build

```bash
cd web
npm install
npm run dev        # http://localhost:3000
npm run build      # checks the numbers, builds to out/, then checks the built pages
```

`npm run check` runs the number check on its own. The build fails if any value in `results.json` differs from its source line, or if a page shows a number that does not come from `results.json`.

## Regenerate the data

From the repository root, with the data folder set:

```bash
DATA_DIR=/path/to/atlas_data python scripts/export_site_data.py
```

It reads the logs and the saved bootstrap files, checks its averaged error bars against `src/figures.py`, and writes `web/src/data/results.json`.

## Deploy

- **Vercel:** import the repository and set the root directory to `web`. No other settings.
- **GitHub Pages:** build with the repository name as base path, then publish `out/` (it already holds `.nojekyll`):

  ```bash
  BASE_PATH=/jetshift npm run build
  ```

The site name, repository and links live in `src/site.ts`.
