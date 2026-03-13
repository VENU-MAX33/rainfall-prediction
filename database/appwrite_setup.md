# Appwrite Database Setup

## Project Configuration

1. **Create an Appwrite Project** at [cloud.appwrite.io](https://cloud.appwrite.io)
2. Note down your **Project ID** and **API Endpoint**
3. Create an **API Key** with database permissions

## Environment Variables

Add these to your backend configuration:

```
APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
APPWRITE_PROJECT_ID=your_project_id
APPWRITE_API_KEY=your_api_key
APPWRITE_DATABASE_ID=rainfall_db
```

## Database: `rainfall_db`

### Collection: `predictions`

| Attribute       | Type    | Size | Required |
|----------------|---------|------|----------|
| `temperature`  | Float   | —    | Yes      |
| `humidity`     | Float   | —    | Yes      |
| `wind_speed`   | Float   | —    | Yes      |
| `pressure`     | Float   | —    | Yes      |
| `prediction`   | String  | 20   | Yes      |
| `confidence`   | Float   | —    | Yes      |
| `model_used`   | String  | 50   | Yes      |
| `timestamp`    | String  | 50   | Yes      |
| `user_id`      | String  | 50   | No       |

**Indexes:**
- `idx_timestamp` — Key on `timestamp` (DESC)
- `idx_prediction` — Key on `prediction`

### Collection: `weather_data`

| Attribute       | Type    | Size | Required |
|----------------|---------|------|----------|
| `date`         | String  | 20   | Yes      |
| `temperature`  | Float   | —    | Yes      |
| `humidity`     | Float   | —    | Yes      |
| `wind_speed`   | Float   | —    | Yes      |
| `pressure`     | Float   | —    | Yes      |
| `rainfall`     | Integer | —    | Yes      |

**Indexes:**
- `idx_date` — Key on `date` (DESC)
- `idx_rainfall` — Key on `rainfall`

## Integration Notes

- The Flask API currently stores predictions in-memory
- To persist to Appwrite, install the Appwrite SDK:
  ```bash
  pip install appwrite
  ```
- Then update `app.py` to save predictions to the `predictions` collection
- Weather data can be bulk-imported from `weather.csv` to the `weather_data` collection
