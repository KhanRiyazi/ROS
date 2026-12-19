# Mentor Guide: your Founder AI backend (Apps Script + Colab)
Each lesson: Concept, Steps, Expected output, Exercise, Quiz. Send your answers to Claude in the chat and ask: "Evaluate my answers for Lesson N".

## Lesson 1: Apps Script backend (your free server + database)
**Concept.** The React app is the *frontend* (what people see). A *backend* stores data. Google Sheet = database. Apps Script = a small JavaScript server. The frontend talks to it by URL.
**Steps.**
1. Create a Google Sheet named `FounderOS_Data`.
2. Extensions > Apps Script. Delete the sample code. Paste `apps-script/Code.gs`. Save.
3. Project Settings (gear) > Script Properties > Add: `API_KEY` = a secret word, and `ADMIN_KEY` = a different secret word.
4. Deploy > New deployment > Web app. Execute as: **Me**. Who has access: **Anyone**. Deploy. Approve permissions (Advanced > Go to project).
5. Copy the Web app URL (ends with `/exec`).
6. Test: open `YOUR_URL?action=all` in the browser.
**Expected output.** `{"ok":true,"data":[]}`
7. In the project folder: `copy .env.example .env`, put the URL and your API_KEY inside, then `npm run dev`.
8. In the app: Dashboard > Add records > save one skill. Open the Sheet: a new row appears in tab `records`. The dot next to "Founder AI" turns green.
**Fixing "doctype" errors.** Access must be Anyone, the URL must end in `/exec`, and after any code change use Deploy > Manage deployments > Edit > New version.
**Exercise.** Add 3 skills and 1 testimonial. Find them in the Sheet.
**Quiz.** (1) Why "Execute as: Me"? (2) GET vs POST: which one saves data? (3) Why does the POST use `text/plain`? (4) Why are there two keys, and which one may appear in the web app?

## Lesson 2: Colab analysis lab
Open `colab/backend_pipeline.ipynb` in Google Colab. Paste your `/exec` URL and run cell by cell. It follows: concept, code, expected output, exercise, quiz, mini project.

## Lesson 3: GitHub Actions (CI/CD)
Concept: a robot that builds and publishes your site and datasets every time you push code.
1. Push the project to GitHub (commands are in README.md).
2. Repo > Settings > Secrets and variables > Actions: add `API_URL`, `API_KEY`, `KAGGLE_USERNAME`, `KAGGLE_KEY`, `KAGGLE_SLUG`, `HF_TOKEN`, `HF_REPO`.
3. Settings > Pages > Source: GitHub Actions.
4. Actions tab > CI-CD > Run workflow. **Expected:** green check marks, a live site link, new dataset versions on Kaggle and Hugging Face.
Quiz: what is a secret, and why is it not in the code?

## Use it like an app on your phone
Open your deployed site in Chrome, menu > Add to Home screen.
