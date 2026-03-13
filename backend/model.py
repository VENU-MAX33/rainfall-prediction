"""
Rainfall Prediction ML Model
Trains Decision Tree and Random Forest classifiers on weather data.
Selects the best model and exports it as rain_model.pkl
"""

import pandas as pd
import numpy as np
import pickle
import os
import json
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report

# ── Generate synthetic weather dataset ──────────────────────────────────
def generate_dataset(filepath, n_samples=2000):
    """Generate a realistic synthetic weather dataset."""
    np.random.seed(42)
    
    dates = pd.date_range(start='2020-01-01', periods=n_samples, freq='D')
    
    # Generate realistic weather features
    # Temperature: 5-45°C with seasonal variation
    day_of_year = np.array([d.timetuple().tm_yday for d in dates])
    seasonal = 15 * np.sin(2 * np.pi * (day_of_year - 80) / 365)
    temperature = 25 + seasonal + np.random.normal(0, 3, n_samples)
    temperature = np.clip(temperature, 5, 48)
    
    # Humidity: 20-100%
    humidity = 60 + np.random.normal(0, 15, n_samples)
    humidity = np.clip(humidity, 20, 100)
    
    # Wind speed: 0-50 km/h
    wind_speed = np.random.exponential(8, n_samples)
    wind_speed = np.clip(wind_speed, 0, 50)
    
    # Pressure: 990-1035 hPa
    pressure = 1013 + np.random.normal(0, 8, n_samples)
    pressure = np.clip(pressure, 990, 1035)
    
    # Rainfall determination (realistic rules)
    rain_prob = (
        0.3 * (humidity / 100) +           # High humidity → more rain
        0.25 * (1 - pressure / 1035) +      # Low pressure → more rain
        0.15 * (wind_speed / 50) +          # High wind → slightly more rain
        0.1 * (1 - temperature / 48) +      # Lower temp → slightly more rain
        np.random.normal(0, 0.08, n_samples)  # Random noise
    )
    rainfall = (rain_prob > 0.35).astype(int)
    
    df = pd.DataFrame({
        'date': dates,
        'temperature': np.round(temperature, 1),
        'humidity': np.round(humidity, 1),
        'wind_speed': np.round(wind_speed, 1),
        'pressure': np.round(pressure, 1),
        'rainfall': rainfall
    })
    
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    df.to_csv(filepath, index=False)
    print(f"✅ Dataset generated: {filepath} ({len(df)} samples)")
    print(f"   Rain: {rainfall.sum()} | No Rain: {len(rainfall) - rainfall.sum()}")
    return df


# ── Train and evaluate models ──────────────────────────────────────────
def train_models(df):
    """Train Decision Tree and Random Forest, return the best model."""
    features = ['temperature', 'humidity', 'wind_speed', 'pressure']
    X = df[features]
    y = df['rainfall']
    
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    
    # Decision Tree
    dt = DecisionTreeClassifier(random_state=42, max_depth=10)
    dt.fit(X_train, y_train)
    dt_acc = accuracy_score(y_test, dt.predict(X_test))
    
    # Random Forest
    rf = RandomForestClassifier(n_estimators=100, random_state=42, max_depth=12)
    rf.fit(X_train, y_train)
    rf_acc = accuracy_score(y_test, rf.predict(X_test))
    
    print(f"\n📊 Model Results:")
    print(f"   Decision Tree Accuracy:  {dt_acc:.4f}")
    print(f"   Random Forest Accuracy:  {rf_acc:.4f}")
    
    # Select the best model
    if rf_acc >= dt_acc:
        best_model = rf
        best_name = "Random Forest"
        best_acc = rf_acc
    else:
        best_model = dt
        best_name = "Decision Tree"
        best_acc = dt_acc
    
    print(f"\n🏆 Best Model: {best_name} ({best_acc:.4f})")
    
    # Detailed classification report for the best model
    y_pred = best_model.predict(X_test)
    print(f"\n{classification_report(y_test, y_pred, target_names=['No Rain', 'Rain'])}")
    
    return best_model, best_name, best_acc, {
        'decision_tree': dt_acc,
        'random_forest': rf_acc
    }


# ── Prediction function ────────────────────────────────────────────────
def predict(model, temperature, humidity, wind_speed, pressure):
    """Make a rainfall prediction."""
    features = np.array([[temperature, humidity, wind_speed, pressure]])
    prediction = model.predict(features)[0]
    probability = model.predict_proba(features)[0]
    
    return {
        'prediction': 'Rain' if prediction == 1 else 'No Rain',
        'probability': float(max(probability)),
        'rain_probability': float(probability[1]),
        'no_rain_probability': float(probability[0])
    }


# ── Main ────────────────────────────────────────────────────────────────
if __name__ == '__main__':
    base_dir = os.path.dirname(os.path.abspath(__file__))
    dataset_path = os.path.join(base_dir, '..', 'dataset', 'weather.csv')
    model_path = os.path.join(base_dir, 'rain_model.pkl')
    meta_path = os.path.join(base_dir, 'model_meta.json')
    
    # Generate dataset
    df = generate_dataset(dataset_path)
    
    # Train models
    model, model_name, accuracy, all_accuracies = train_models(df)
    
    # Save the best model
    with open(model_path, 'wb') as f:
        pickle.dump(model, f)
    print(f"\n💾 Model saved: {model_path}")
    
    # Save model metadata
    meta = {
        'model_name': model_name,
        'accuracy': accuracy,
        'all_accuracies': all_accuracies,
        'features': ['temperature', 'humidity', 'wind_speed', 'pressure']
    }
    with open(meta_path, 'w') as f:
        json.dump(meta, f, indent=2)
    print(f"💾 Metadata saved: {meta_path}")
    
    # Quick test prediction
    result = predict(model, 25, 80, 12, 1005)
    print(f"\n🧪 Test prediction (25°C, 80% humidity, 12 km/h wind, 1005 hPa):")
    print(f"   Result: {result['prediction']} (confidence: {result['probability']:.2%})")
