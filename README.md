# My Portfolio — Automation & Live Activity

This repo contains a portfolio site with a live-updating GitHub-style activity grid.

## What I added

- `scripts/generate_activity_json.py` — generates `assets/data/activity.json`.
  - If `GITHUB_TOKEN` is available in the environment, it will fetch your GitHub contribution calendar via the GraphQL API and produce a 26x7 grid (last 26 weeks).
  - Otherwise it falls back to a weighted random generator.
- `.github/workflows/update-activity-grid.yml` — GitHub Actions workflow scheduled to run on the 1st of every month (and manually).
  - Uses `${{ secrets.GITHUB_TOKEN }}` (no extra secret required for reading public contribution data).
- `index2_0.html` — UI updates:
  - Loads `assets/data/activity.json` and renders the activity grid.
  - Adds a `DOWNLOAD_CV` button which opens an embedded viewer for `assets/resume.pdf`.
  - Adds a contact form scaffold (front-end handler included). Replace with EmailJS or backend as needed.
  - Theme persistence via `localStorage`.

## To enable live contributions (recommended)

1. Push this repo to GitHub (it seems already configured).
2. Ensure the Actions workflow is visible under the repository `Actions` tab.
3. The workflow uses `secrets.GITHUB_TOKEN` (provided automatically by GitHub Actions) to query the GraphQL API. No extra secret is required for public data.

If you want to fetch data for a different username, set the repository secret `GH_USERNAME` or export `GH_USERNAME` in the environment where the script runs.

## Upload your resume

Place your PDF at `assets/resume.pdf`. The top-right `DOWNLOAD_CV` button opens the in-page viewer and also supports download.

## Contact form

I added a scaffolded front-end handler. To send real emails:

- Option A (no backend): Use EmailJS — add their SDK and replace the placeholder call with `emailjs.send()` and set your `service_id` and `template_id`.
- Option B (recommended): Implement a tiny backend (FastAPI or Netlify Function) to accept POST requests and forward them to your email provider.

## Next improvements (optional)

- Add Lighthouse CI workflow to enforce performance budgets.
- Optimize images and host with Brotli/Gzip.
- Add privacy-aware analytics (Plausible / Fathom).

---

If you want, I can now:
- Wire the generator to fetch full GitHub contribution counts for a specific user and map them more precisely.
- Add EmailJS integration with example IDs (you'll still need to add your keys).
- Add Lighthouse CI workflow and an assets optimization script.

Tell me which of these you'd like next and I will implement it.
