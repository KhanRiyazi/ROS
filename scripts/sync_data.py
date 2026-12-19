"""Pull records from Apps Script and publish to Kaggle + Hugging Face.
Env: API_URL, KAGGLE_USERNAME, KAGGLE_KEY, HF_TOKEN, HF_REPO (user/dataset-name), KAGGLE_SLUG
"""
import json, os, urllib.request
import pandas as pd

rows = json.load(urllib.request.urlopen(os.environ["API_URL"] + "?action=all"))["data"]
df = pd.DataFrame(rows)
os.makedirs("data", exist_ok=True)
df.to_csv("data/records.csv", index=False)
for t, g in df.groupby("type"):
    g.dropna(axis=1, how="all").to_csv(f"data/{t}s.csv", index=False)
user = os.environ["KAGGLE_USERNAME"]
json.dump({"title": "Entrepreneur Trainer Data", "id": f"{user}/{os.environ['KAGGLE_SLUG']}",
           "licenses": [{"name": "CC0-1.0"}]}, open("data/dataset-metadata.json", "w"))
os.system("kaggle datasets version -p data -m 'auto sync' --dir-mode zip || kaggle datasets create -p data --dir-mode zip")
from huggingface_hub import HfApi
api = HfApi(token=os.environ["HF_TOKEN"])
api.create_repo(os.environ["HF_REPO"], repo_type="dataset", exist_ok=True)
api.upload_folder(folder_path="data", repo_id=os.environ["HF_REPO"], repo_type="dataset")
print("Synced", len(df), "records")
