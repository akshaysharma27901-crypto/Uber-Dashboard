import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import (f1_score, mean_absolute_error, mean_squared_error,
                             r2_score, roc_auc_score)
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

RAW = Path("data.csv")   # change if your file name differs
CLEAN = Path("data.csv")
MODELS = Path("models")
MODELS.mkdir(exist_ok=True)
SEED = 42

# ------------------------------------------------------------------ 1. LOAD
df = pd.read_csv(RAW, na_values=["null", "NULL", "", "NaN"])
df.columns = df.columns.str.strip()
print("Raw shape:", df.shape)

# ----------------------------------------------------------------- 2. CLEAN
df = df.drop_duplicates(subset="Booking ID")

df["datetime"] = pd.to_datetime(
    df["Date"].astype(str) + " " + df["Time"].astype(str), errors="coerce"
)
df = df.dropna(subset=["datetime"]).copy()

text_cols = ["Booking Status", "Vehicle Type", "Pickup Location", "Drop Location",
             "Payment Method", "Reason for cancelling by Customer",
             "Driver Cancellation Reason", "Incomplete Rides Reason"]
for c in text_cols:
    df[c] = df[c].astype("string").str.strip()

# flags: missing means "did not happen"
for c in ["Cancelled Rides by Customer", "Cancelled Rides by Driver", "Incomplete Rides"]:
    df[c] = df[c].fillna(0).astype(int)
for c in ["Reason for cancelling by Customer", "Driver Cancellation Reason",
          "Incomplete Rides Reason", "Payment Method"]:
    df[c] = df[c].fillna("None")

# ------------------------------------------------------ 3. FEATURE EXTRACTION
df["date"] = df["datetime"].dt.date
df["hour"] = df["datetime"].dt.hour
df["day_of_week"] = df["datetime"].dt.dayofweek          # 0 = Monday
df["weekday"] = df["datetime"].dt.day_name()
df["month"] = df["datetime"].dt.month
df["is_weekend"] = (df["day_of_week"] >= 5).astype(int)
df["is_peak"] = df["hour"].isin([7, 8, 9, 10, 17, 18, 19, 20, 21]).astype(int)
# target 1: ride did not complete (cancelled / no driver / incomplete)
df["not_completed"] = (df["Booking Status"] != "Completed").astype(int)

df.to_csv(CLEAN, index=False)
print("Clean shape:", df.shape, "| saved to", CLEAN)

# -------------------------------------------------------------- 4. CORRELATION
num_cols = ["Avg VTAT", "Avg CTAT", "Booking Value", "Ride Distance",
            "Driver Ratings", "Customer Rating", "hour", "day_of_week", "is_peak"]
print("\nCorrelation with Booking Value:\n",
      df[num_cols].corr()["Booking Value"].sort_values(ascending=False))

# ---------------------------------------------------------------- 5. OPTIONS
options = {
    "vehicle_types": sorted(df["Vehicle Type"].dropna().unique().tolist()),
    "locations": sorted(set(df["Pickup Location"].dropna()) | set(df["Drop Location"].dropna())),
    "payment_methods": sorted(df.loc[df["Payment Method"] != "None", "Payment Method"].unique().tolist()),
    "median_distance": float(df["Ride Distance"].median()),
}
json.dump(options, open(MODELS / "options.json", "w"), indent=2)

metrics = {}

# ------------------------------------------- 6. CLASSIFICATION: will ride fail?
# IMPORTANT: only use info known at booking time. Columns such as ratings,
# booking value, payment method, cancel reasons, CTAT/VTAT are only filled AFTER
# the outcome is known, so using them would be data leakage.
cls_cat = ["Vehicle Type", "Pickup Location", "Drop Location"]
cls_num = ["hour", "day_of_week", "month", "is_weekend", "is_peak"]

X = df[cls_cat + cls_num]
y = df["not_completed"]
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=SEED)

cls_pipe = Pipeline([
    ("prep", ColumnTransformer(
        [("cat", OneHotEncoder(handle_unknown="ignore", min_frequency=20), cls_cat)],
        remainder="passthrough")),
    ("model", RandomForestClassifier(n_estimators=200, min_samples_leaf=20,
                                     class_weight="balanced", n_jobs=-1, random_state=SEED)),
])
cls_pipe.fit(X_tr, y_tr)
proba = cls_pipe.predict_proba(X_te)[:, 1]
pred = (proba >= 0.5).astype(int)
cv_auc = cross_val_score(cls_pipe, X_tr, y_tr, cv=3, scoring="roc_auc", n_jobs=-1)
metrics["classification"] = {
    "target": "Ride not completed (cancelled / no driver / incomplete)",
    "roc_auc_test": round(roc_auc_score(y_te, proba), 4),
    "f1_test": round(f1_score(y_te, pred), 4),
    "roc_auc_cv_mean": round(float(cv_auc.mean()), 4),
    "base_rate": round(float(y.mean()), 4),
}
joblib.dump(cls_pipe, MODELS / "cancel_model.joblib")

# Feature importance (grouped back to original columns)
names = cls_pipe.named_steps["prep"].get_feature_names_out()
imp = pd.Series(cls_pipe.named_steps["model"].feature_importances_, index=names)
imp.index = [n.split("__")[1].split("_")[0] if n.startswith("cat") else n.split("__")[1] for n in imp.index]
imp = imp.groupby(level=0).sum().sort_values(ascending=False)
imp.to_csv(MODELS / "cls_importance.csv", header=["importance"])

# ----------------------------------------------- 7. REGRESSION: predict fare
done = df[(df["Booking Status"] == "Completed")].dropna(subset=["Booking Value", "Ride Distance"]).copy()
cap = done["Booking Value"].quantile(0.99)               # tame extreme outliers
done["Booking Value"] = done["Booking Value"].clip(upper=cap)

reg_cat = ["Vehicle Type", "Payment Method"]
reg_num = ["Ride Distance", "hour", "day_of_week", "is_peak"]
Xr, yr = done[reg_cat + reg_num], done["Booking Value"]
Xr_tr, Xr_te, yr_tr, yr_te = train_test_split(Xr, yr, test_size=0.2, random_state=SEED)

def make_reg(model):
    return Pipeline([
        ("prep", ColumnTransformer([("cat", OneHotEncoder(handle_unknown="ignore"), reg_cat)],
                                   remainder="passthrough")),
        ("model", model),
    ])

candidates = {
    "LinearRegression": make_reg(LinearRegression()),
    "RandomForest": make_reg(RandomForestRegressor(n_estimators=200, min_samples_leaf=5,
                                                   n_jobs=-1, random_state=SEED)),
}
best_name, best_rmse, best_model, reg_scores = None, np.inf, None, {}
for name, mdl in candidates.items():
    mdl.fit(Xr_tr, yr_tr)
    p = mdl.predict(Xr_te)
    rmse = float(np.sqrt(mean_squared_error(yr_te, p)))
    reg_scores[name] = {"rmse": round(rmse, 2),
                        "mae": round(mean_absolute_error(yr_te, p), 2),
                        "r2": round(r2_score(yr_te, p), 4)}
    if rmse < best_rmse:
        best_name, best_rmse, best_model = name, rmse, mdl
metrics["regression"] = {"target": "Booking Value (fare)", "best_model": best_name, "scores": reg_scores}
joblib.dump(best_model, MODELS / "fare_model.joblib")

json.dump(metrics, open(MODELS / "metrics.json", "w"), indent=2)
print("\nMetrics:\n", json.dumps(metrics, indent=2))
print("\nDone. Now run:  streamlit run app.py")