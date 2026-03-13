"""
Rainfall Prediction Flask API
Serves predictions, analytics, and history.
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import pickle
import os
import json
import numpy as np
import pandas as pd
from datetime import datetime

app = Flask(__name__)
CORS(app)

# ── Load model and data ────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, 'rain_model.pkl')
META_PATH = os.path.join(BASE_DIR, 'model_meta.json')
DATASET_PATH = os.path.join(BASE_DIR, '..', 'dataset', 'weather.csv')

# Train model if not exists
if not os.path.exists(MODEL_PATH):
    print("⚠️  Model not found. Training now...")
    import model as ml_model
    df = ml_model.generate_dataset(DATASET_PATH)
    trained_model, name, acc, all_acc = ml_model.train_models(df)
    with open(MODEL_PATH, 'wb') as f:
        pickle.dump(trained_model, f)
    meta = {'model_name': name, 'accuracy': acc, 'all_accuracies': all_acc,
            'features': ['temperature', 'humidity', 'wind_speed', 'pressure']}
    with open(META_PATH, 'w') as f:
        json.dump(meta, f, indent=2)
    print("✅ Model trained and saved.")

# Load model
with open(MODEL_PATH, 'rb') as f:
    model = pickle.load(f)

# Load metadata
with open(META_PATH, 'r') as f:
    model_meta = json.load(f)

# Load dataset for analytics
weather_df = pd.read_csv(DATASET_PATH, parse_dates=['date'])

# In-memory prediction history
prediction_history = []


# ── Routes ──────────────────────────────────────────────────────────────

@app.route('/')
def health():
    return jsonify({
        'status': 'ok',
        'model': model_meta['model_name'],
        'accuracy': model_meta['accuracy'],
        'message': 'Rainfall Prediction API is running 🌧️'
    })


@app.route('/predict', methods=['POST'])
def predict():
    """Predict rainfall from weather parameters."""
    try:
        data = request.get_json()
        
        # Validate input
        required = ['temperature', 'humidity', 'wind_speed', 'pressure']
        for field in required:
            if field not in data:
                return jsonify({'error': f'Missing field: {field}'}), 400
        
        temp = float(data['temperature'])
        hum = float(data['humidity'])
        wind = float(data['wind_speed'])
        pres = float(data['pressure'])
        
        # Make prediction
        features = np.array([[temp, hum, wind, pres]])
        prediction = model.predict(features)[0]
        probability = model.predict_proba(features)[0]
        
        result = {
            'prediction': 'Rain' if prediction == 1 else 'No Rain',
            'confidence': float(max(probability)),
            'rain_probability': float(probability[1]),
            'no_rain_probability': float(probability[0]),
            'model_used': model_meta['model_name'],
            'input': {
                'temperature': temp,
                'humidity': hum,
                'wind_speed': wind,
                'pressure': pres
            },
            'timestamp': datetime.now().isoformat()
        }
        
        # Store in history
        prediction_history.append(result)
        if len(prediction_history) > 100:
            prediction_history.pop(0)
        
        return jsonify(result)
    
    except ValueError as e:
        return jsonify({'error': f'Invalid input: {str(e)}'}), 400
    except Exception as e:
        return jsonify({'error': f'Server error: {str(e)}'}), 500


@app.route('/analytics')
def analytics():
    """Return weather analytics data for the dashboard."""
    try:
        df = weather_df.copy()
        df['month'] = df['date'].dt.month
        df['month_name'] = df['date'].dt.strftime('%b')
        df['year'] = df['date'].dt.year
        
        # Monthly rainfall counts
        monthly = df.groupby('month').agg(
            rain_days=('rainfall', 'sum'),
            total_days=('rainfall', 'count'),
            avg_temp=('temperature', 'mean'),
            avg_humidity=('humidity', 'mean'),
            avg_wind=('wind_speed', 'mean'),
            avg_pressure=('pressure', 'mean')
        ).reset_index()
        
        month_names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                       'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        
        monthly_data = []
        for _, row in monthly.iterrows():
            monthly_data.append({
                'month': month_names[int(row['month']) - 1],
                'rain_days': int(row['rain_days']),
                'total_days': int(row['total_days']),
                'rain_percentage': round(row['rain_days'] / row['total_days'] * 100, 1),
                'avg_temp': round(row['avg_temp'], 1),
                'avg_humidity': round(row['avg_humidity'], 1),
                'avg_wind': round(row['avg_wind'], 1),
                'avg_pressure': round(row['avg_pressure'], 1)
            })
        
        # Overall statistics
        total_rain = int(df['rainfall'].sum())
        total_no_rain = int(len(df) - total_rain)
        
        # Feature correlation with rainfall
        correlations = {
            'temperature': round(df['temperature'].corr(df['rainfall']), 3),
            'humidity': round(df['humidity'].corr(df['rainfall']), 3),
            'wind_speed': round(df['wind_speed'].corr(df['rainfall']), 3),
            'pressure': round(df['pressure'].corr(df['rainfall']), 3)
        }
        
        # Weather distribution for scatter plots
        sample = df.sample(min(200, len(df)), random_state=42)
        scatter_data = {
            'temperature': sample['temperature'].tolist(),
            'humidity': sample['humidity'].tolist(),
            'rainfall': sample['rainfall'].tolist()
        }
        
        return jsonify({
            'monthly': monthly_data,
            'overall': {
                'total_records': len(df),
                'rain_days': total_rain,
                'no_rain_days': total_no_rain,
                'rain_percentage': round(total_rain / len(df) * 100, 1)
            },
            'model_accuracy': model_meta['all_accuracies'],
            'best_model': model_meta['model_name'],
            'best_accuracy': model_meta['accuracy'],
            'correlations': correlations,
            'scatter_data': scatter_data
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/history')
def history():
    """Return recent prediction history."""
    return jsonify({
        'history': list(reversed(prediction_history)),
        'total': len(prediction_history)
    })


if __name__ == '__main__':
    print("🌧️  Rainfall Prediction API starting...")
    print(f"📊 Model: {model_meta['model_name']} (accuracy: {model_meta['accuracy']:.4f})")
    print(f"📁 Dataset: {len(weather_df)} records")
    app.run(debug=True, port=5000)
