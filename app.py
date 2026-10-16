import json
from pathlib import Path

import joblib
import pandas as pd
import plotly.express as px
import streamlit as st

st.set_page_config(page_title="Uber Analytics Dashboard", page_icon="🚖", layout="wide")


@st.cache_data
def load_data():
    df = pd.read_csv("data.csv", parse_dates=["datetime"])
    df["date"] = df["datetime"].dt.date
    return df


@st.cache_resource
def load_models():
    m = Path("models")
    return (joblib.load(m / "cancel_model.joblib"),
            joblib.load(m / "fare_model.joblib"),
            json.load(open(m / "options.json")),
            json.load(open(m / "metrics.json")))


df = load_data()
cancel_model, fare_model, options, metrics = load_models()

# ---------------------------------------------------------------- SIDEBAR
st.sidebar.header("Filters")
dmin, dmax = df["date"].min(), df["date"].max()
dr = st.sidebar.date_input("Date range", (dmin, dmax), min_value=dmin, max_value=dmax)
if isinstance(dr, tuple) and len(dr) == 2:
    start, end = dr
else:
    start, end = dmin, dmax
vehicles = st.sidebar.multiselect("Vehicle type", sorted(df["Vehicle Type"].dropna().unique()),
                                  default=sorted(df["Vehicle Type"].dropna().unique()))
statuses = st.sidebar.multiselect("Booking status", sorted(df["Booking Status"].unique()),
                                  default=sorted(df["Booking Status"].unique()))

f = df[(df["date"] >= start) & (df["date"] <= end)
       & (df["Vehicle Type"].isin(vehicles)) & (df["Booking Status"].isin(statuses))]

st.title("🚖 Uber Ride Analytics & Prediction")
tab1, tab2, tab3, tab4 = st.tabs(["Overview", "Correlations", "Predict", "Model performance"])

# --------------------------------------------------------------- OVERVIEW
with tab1:
    if f.empty:
        st.warning("No data for the selected filters.")
        st.stop()
    completed = f[f["Booking Status"] == "Completed"]
    c1, c2, c3, c4, c5 = st.columns(5)
    c1.metric("Total bookings", f"{len(f):,}")
    c2.metric("Completion rate", f"{(f['Booking Status'] == 'Completed').mean():.1%}")
    c3.metric("Cancellation rate", f"{f['Booking Status'].str.contains('Cancelled').mean():.1%}")
    c4.metric("Avg fare", f"₹{completed['Booking Value'].mean():,.0f}")
    c5.metric("Avg distance", f"{completed['Ride Distance'].mean():.1f} km")

    a, b = st.columns(2)
    hourly = f.groupby("hour").size().reset_index(name="rides")
    a.plotly_chart(px.line(hourly, x="hour", y="rides", markers=True, title="Bookings by hour"),
                   use_container_width=True)
    order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    wk = f.groupby("weekday").size().reindex(order).reset_index(name="rides")
    b.plotly_chart(px.bar(wk, x="weekday", y="rides", title="Bookings by weekday"),
                   use_container_width=True)

    a, b = st.columns(2)
    st_counts = f["Booking Status"].value_counts().reset_index()
    st_counts.columns = ["status", "count"]
    a.plotly_chart(px.pie(st_counts, names="status", values="count", hole=0.4,
                          title="Booking status split"), use_container_width=True)
    vt = completed.groupby("Vehicle Type")["Booking Value"].mean().reset_index()
    b.plotly_chart(px.bar(vt, x="Vehicle Type", y="Booking Value", title="Average fare by vehicle type"),
                   use_container_width=True)

    heat = f.pivot_table(index="weekday", columns="hour", values="Booking ID", aggfunc="count").reindex(order)
    st.plotly_chart(px.imshow(heat, aspect="auto", color_continuous_scale="YlOrRd",
                              title="Demand heatmap (weekday x hour)"), use_container_width=True)

    a, b = st.columns(2)
    cust = f.loc[f["Reason for cancelling by Customer"] != "None", "Reason for cancelling by Customer"].value_counts().reset_index()
    cust.columns = ["reason", "count"]
    a.plotly_chart(px.bar(cust, x="count", y="reason", orientation="h",
                          title="Customer cancellation reasons"), use_container_width=True)
    drv = f.loc[f["Driver Cancellation Reason"] != "None", "Driver Cancellation Reason"].value_counts().reset_index()
    drv.columns = ["reason", "count"]
    b.plotly_chart(px.bar(drv, x="count", y="reason", orientation="h",
                          title="Driver cancellation reasons"), use_container_width=True)

    top = f["Pickup Location"].value_counts().head(10).reset_index()
    top.columns = ["location", "bookings"]
    st.plotly_chart(px.bar(top, x="bookings", y="location", orientation="h",
                           title="Top 10 pickup locations"), use_container_width=True)

# ------------------------------------------------------------ CORRELATIONS
with tab2:
    num = ["Avg VTAT", "Avg CTAT", "Booking Value", "Ride Distance", "Driver Ratings",
           "Customer Rating", "hour", "day_of_week", "is_peak"]
    corr = f[num].corr()
    st.plotly_chart(px.imshow(corr, text_auto=".2f", zmin=-1, zmax=1,
                              color_continuous_scale="RdBu_r", title="Correlation matrix"),
                    use_container_width=True)
    imp = pd.read_csv("models/cls_importance.csv", index_col=0).head(10).reset_index()
    imp.columns = ["feature", "importance"]
    st.plotly_chart(px.bar(imp, x="importance", y="feature", orientation="h",
                           title="Feature importance: ride-not-completed model"),
                    use_container_width=True)

# ----------------------------------------------------------------- PREDICT
with tab3:
    left, right = st.columns(2)

    with left:
        st.subheader("Will this booking fail?")
        with st.form("cls_form"):
            v = st.selectbox("Vehicle type", options["vehicle_types"], key="cv")
            pu = st.selectbox("Pickup", options["locations"], key="cpu")
            dp = st.selectbox("Drop", options["locations"], index=1, key="cdp")
            hr = st.slider("Hour of day", 0, 23, 18, key="ch")
            dow = st.selectbox("Day of week", range(7), format_func=lambda i: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i], key="cd")
            mo = st.slider("Month", 1, 12, 6, key="cm")
            go1 = st.form_submit_button("Predict risk")
        if go1:
            row = pd.DataFrame([{
                "Vehicle Type": v, "Pickup Location": pu, "Drop Location": dp,
                "hour": hr, "day_of_week": dow, "month": mo,
                "is_weekend": int(dow >= 5),
                "is_peak": int(hr in [7, 8, 9, 10, 17, 18, 19, 20, 21]),
            }])
            p = cancel_model.predict_proba(row)[0, 1]
            base = metrics["classification"]["base_rate"]
            st.metric("Probability ride is not completed", f"{p:.1%}",
                      delta=f"{(p - base):+.1%} vs average", delta_color="inverse")

    with right:
        st.subheader("Estimate the fare")
        with st.form("reg_form"):
            v2 = st.selectbox("Vehicle type", options["vehicle_types"], key="rv")
            dist = st.number_input("Distance (km)", 0.5, 100.0, round(options["median_distance"], 1), key="rd")
            pay = st.selectbox("Payment method", options["payment_methods"], key="rp")
            hr2 = st.slider("Hour of day", 0, 23, 18, key="rh")
            dow2 = st.selectbox("Day of week", range(7), format_func=lambda i: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i], key="rdw")
            go2 = st.form_submit_button("Estimate fare")
        if go2:
            row = pd.DataFrame([{
                "Vehicle Type": v2, "Payment Method": pay, "Ride Distance": dist,
                "hour": hr2, "day_of_week": dow2,
                "is_peak": int(hr2 in [7, 8, 9, 10, 17, 18, 19, 20, 21]),
            }])
            st.metric("Estimated fare", f"₹{fare_model.predict(row)[0]:,.0f}")

# ------------------------------------------------------------- PERFORMANCE
with tab4:
    st.subheader("Classification (ride not completed)")
    st.json(metrics["classification"])
    st.subheader("Regression (fare)")
    st.json(metrics["regression"])
    st.caption("Classifier uses only information known at booking time (no leakage).")