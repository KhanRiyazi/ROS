# Entrepreneur Data Platform
React+Vite UI -> Apps Script API (Google Sheet) -> Colab / GitHub Actions -> Kaggle + Hugging Face.
1. Sheet > Apps Script: paste apps-script/Code.gs, set Script Property API_KEY, deploy as Web app (Anyone).
2. copy .env.example to .env, fill values. npm install, npm run dev.
3. Notes with images need the updated Code.gs: redeploy a New version and approve Drive access once.
4. In Apps Script also add a second Script Property ADMIN_KEY (different secret; read private notes only from Colab).
5. GitHub repo secrets: API_URL, API_KEY, KAGGLE_USERNAME, KAGGLE_KEY, KAGGLE_SLUG, HF_TOKEN, HF_REPO.
4. Settings > Pages > Source: GitHub Actions. Push to main.
Note: API_KEY is bundled into the public frontend, so treat it as a spam guard, not true security.
