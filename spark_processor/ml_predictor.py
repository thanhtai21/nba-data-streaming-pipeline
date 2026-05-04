"""
Advanced ML Predictive Model for NBA Reddit Viral Trend Prediction
Includes time series forecasting, growth tracking, and multi-model ensemble
"""

import os
import json
import logging
from datetime import datetime, timedelta
from typing import List, Dict, Any, Tuple
import warnings
warnings.filterwarnings('ignore')

import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from collections import Counter
import pickle
import glob

# Time series forecasting
from statsmodels.tsa.arima.model import ARIMA
from statsmodels.tsa.holtwinters import ExponentialSmoothing
try:
    from prophet import Prophet
    PROPHET_AVAILABLE = True
except ImportError:
    PROPHET_AVAILABLE = False
    logging.warning("Prophet not available, using alternative models")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class TimeSeriesForecaster:
    """Advanced time series forecasting for viral trend prediction"""
    
    def __init__(self):
        self.models = {}
        
    def prepare_time_series(self, data: pd.DataFrame, metric: str) -> pd.DataFrame:
        """Prepare time series data for forecasting"""
        try:
            ts_data = data.copy()
            ts_data['timestamp'] = pd.to_datetime(ts_data['timestamp'])
            ts_data = ts_data.set_index('timestamp')
            
            # Resample to hourly aggregation
            ts_resampled = ts_data[metric].resample('1H').agg(['sum', 'mean', 'count'])
            ts_resampled = ts_resampled.fillna(0)
            
            return ts_resampled
        except Exception as e:
            logger.error(f"Error preparing time series: {e}")
            return pd.DataFrame()
    
    def forecast_arima(self, series: pd.Series, periods: int = 24) -> Tuple[np.ndarray, Dict]:
        """ARIMA time series forecasting"""
        try:
            if len(series) < 10:
                return np.zeros(periods), {'success': False, 'reason': 'insufficient_data'}
            
            # Auto ARIMA parameters
            model = ARIMA(series, order=(1, 1, 1))
            fitted = model.fit()
            
            forecast = fitted.forecast(steps=periods)
            
            return forecast.values, {
                'success': True,
                'model': 'ARIMA',
                'aic': fitted.aic,
                'bic': fitted.bic
            }
        except Exception as e:
            logger.warning(f"ARIMA forecast failed: {e}")
            return np.zeros(periods), {'success': False, 'error': str(e)}
    
    def forecast_exponential_smoothing(self, series: pd.Series, periods: int = 24) -> Tuple[np.ndarray, Dict]:
        """Exponential Smoothing (Holt-Winters) forecasting"""
        try:
            if len(series) < 24:
                return np.zeros(periods), {'success': False, 'reason': 'insufficient_data'}
            
            model = ExponentialSmoothing(
                series,
                seasonal_periods=24,
                trend='add',
                seasonal='add',
                initialization_method='estimated'
            )
            fitted = model.fit()
            forecast = fitted.forecast(steps=periods)
            
            return forecast.values, {
                'success': True,
                'model': 'ExponentialSmoothing',
                'aic': fitted.aic
            }
        except Exception as e:
            logger.warning(f"Exponential smoothing failed: {e}")
            # Fallback to simple moving average
            return self._simple_forecast(series, periods), {'success': False, 'fallback': True}
    
    def forecast_prophet(self, series: pd.Series, periods: int = 24) -> Tuple[np.ndarray, Dict]:
        """Prophet time series forecasting (Meta/Facebook)"""
        if not PROPHET_AVAILABLE:
            return np.zeros(periods), {'success': False, 'reason': 'prophet_not_available'}
        
        try:
            if len(series) < 10:
                return np.zeros(periods), {'success': False, 'reason': 'insufficient_data'}
            
            # Prepare Prophet dataframe
            df = pd.DataFrame({
                'ds': series.index,
                'y': series.values
            })
            
            # Initialize and fit Prophet
            model = Prophet(
                daily_seasonality=True,
                yearly_seasonality=False,
                weekly_seasonality=True,
                changepoint_prior_scale=0.05
            )
            model.fit(df)
            
            # Make future dataframe
            future = model.make_future_dataframe(periods=periods, freq='H')
            forecast = model.predict(future)
            
            # Get forecast values
            forecast_values = forecast['yhat'].tail(periods).values
            
            return forecast_values, {
                'success': True,
                'model': 'Prophet',
                'components': ['trend', 'weekly', 'daily']
            }
        except Exception as e:
            logger.warning(f"Prophet forecast failed: {e}")
            return np.zeros(periods), {'success': False, 'error': str(e)}
    
    def _simple_forecast(self, series: pd.Series, periods: int) -> np.ndarray:
        """Simple moving average forecast as fallback"""
        if len(series) == 0:
            return np.zeros(periods)
        
        last_avg = series.tail(min(24, len(series))).mean()
        trend = 0
        if len(series) > 2:
            trend = (series.iloc[-1] - series.iloc[0]) / len(series)
        
        forecast = [last_avg + trend * i for i in range(1, periods + 1)]
        return np.array(forecast)
    
    def ensemble_forecast(self, series: pd.Series, periods: int = 24) -> Dict[str, Any]:
        """Ensemble forecast combining multiple models"""
        forecasts = []
        weights = []
        metadata = {}
        
        # ARIMA
        arima_forecast, arima_meta = self.forecast_arima(series, periods)
        if arima_meta['success']:
            forecasts.append(arima_forecast)
            weights.append(0.4)
            metadata['arima'] = arima_meta
        
        # Exponential Smoothing
        exp_forecast, exp_meta = self.forecast_exponential_smoothing(series, periods)
        if exp_meta['success']:
            forecasts.append(exp_forecast)
            weights.append(0.35)
            metadata['exponential_smoothing'] = exp_meta
        
        # Prophet
        if PROPHET_AVAILABLE:
            prophet_forecast, prophet_meta = self.forecast_prophet(series, periods)
            if prophet_meta['success']:
                forecasts.append(prophet_forecast)
                weights.append(0.25)
                metadata['prophet'] = prophet_meta
        
        # Ensemble combination
        if forecasts:
            weights = np.array(weights) / sum(weights)
            ensemble = np.average(forecasts, axis=0, weights=weights)
        else:
            ensemble = self._simple_forecast(series, periods)
            metadata['fallback'] = 'simple_moving_average'
        
        return {
            'forecast': ensemble.tolist(),
            'periods': periods,
            'models_used': list(metadata.keys()),
            'metadata': metadata
        }


class GrowthAnalyzer:
    """Analyze growth trends and momentum"""
    
    @staticmethod
    def calculate_growth_rate(series: pd.Series, window: int = 24) -> Dict[str, float]:
        """Calculate various growth metrics"""
        try:
            if len(series) < window:
                return {'growth_rate': 0, 'acceleration': 0, 'momentum': 0}
            
            recent = series.tail(window)
            older = series.tail(window * 2).head(window)
            
            recent_mean = recent.mean()
            older_mean = older.mean()
            
            # Growth rate
            if older_mean > 0:
                growth_rate = (recent_mean - older_mean) / older_mean
            else:
                growth_rate = 0
            
            # Acceleration (change in growth)
            if len(series) >= window * 3:
                oldest = series.tail(window * 3).head(window)
                oldest_mean = oldest.mean()
                if oldest_mean > 0:
                    old_growth = (older_mean - oldest_mean) / oldest_mean
                    acceleration = growth_rate - old_growth
                else:
                    acceleration = 0
            else:
                acceleration = 0
            
            # Momentum score
            momentum = recent_mean * (1 + growth_rate)
            
            return {
                'growth_rate': float(growth_rate),
                'acceleration': float(acceleration),
                'momentum': float(momentum),
                'recent_avg': float(recent_mean),
                'older_avg': float(older_mean)
            }
        except Exception as e:
            logger.error(f"Error calculating growth: {e}")
            return {'growth_rate': 0, 'acceleration': 0, 'momentum': 0}
    
    @staticmethod
    def detect_trending_topics(data: pd.DataFrame, min_mentions: int = 3) -> List[Dict]:
        """Detect topics with high growth momentum"""
        trending = []
        
        try:
            # Group by topic/entity
            for entity_type in ['teams', 'players']:
                entities = []
                for _, row in data.iterrows():
                    try:
                        entities_json = row.get('entities_json', '{}')
                        if isinstance(entities_json, str):
                            entities_data = json.loads(entities_json)
                            entities.extend(entities_data.get(entity_type, []))
                    except:
                        pass
                
                # Count occurrences
                entity_counts = Counter(entities)
                
                for entity, count in entity_counts.most_common(20):
                    if count >= min_mentions:
                        # Filter data for this entity
                        entity_data = data[data['entities_json'].str.contains(entity, na=False)]
                        
                        if len(entity_data) > 0:
                            # Calculate metrics
                            avg_score = entity_data['score'].mean() if 'score' in entity_data else 0
                            avg_engagement = entity_data['engagement_score'].mean() if 'engagement_score' in entity_data else 0
                            
                            trending.append({
                                'entity': entity,
                                'type': entity_type[:-1],  # Remove 's'
                                'mentions': count,
                                'avg_score': float(avg_score),
                                'avg_engagement': float(avg_engagement),
                                'trend_score': count * (1 + avg_engagement / 100)
                            })
            
            # Sort by trend score
            trending.sort(key=lambda x: x['trend_score'], reverse=True)
            return trending[:15]
            
        except Exception as e:
            logger.error(f"Error detecting trending topics: {e}")
            return []


class ViralTrendPredictor:
    """Enhanced viral trend predictor with time series and ensemble models"""
    
    def __init__(self, storage_path: str = "/storage"):
        self.storage_path = storage_path
        self.model_path = f"{storage_path}/models/viral_predictor.pkl"
        self.scaler_path = f"{storage_path}/models/scaler.pkl"
        self.ensemble_path = f"{storage_path}/models/ensemble_model.pkl"
        self.growth_cache_path = f"{storage_path}/results/growth_trends.json"
        
        self.rf_model = None
        self.gb_model = None
        self.scaler = None
        self.forecaster = TimeSeriesForecaster()
        self.growth_analyzer = GrowthAnalyzer()
        
    def extract_features(self, df: pd.DataFrame) -> pd.DataFrame:
        """Extract enhanced features for ML model"""
        features = pd.DataFrame()
        
        # Time-based features
        df['timestamp_dt'] = pd.to_datetime(df['timestamp'], errors='coerce')
        df['hour'] = df['timestamp_dt'].dt.hour
        df['day_of_week'] = df['timestamp_dt'].dt.dayofweek
        df['is_weekend'] = df['day_of_week'].isin([5, 6]).astype(int)
        df['is_prime_time'] = df['hour'].isin([18, 19, 20, 21, 22]).astype(int)
        
        # Engagement features
        features['score'] = df.get('score', 0).fillna(0)
        features['num_comments'] = df.get('num_comments', 0).fillna(0)
        features['upvote_ratio'] = df.get('upvote_ratio', 0.5).fillna(0.5)
        features['hour'] = df['hour']
        features['is_weekend'] = df['is_weekend']
        features['is_prime_time'] = df['is_prime_time']
        
        # Derived engagement metrics
        features['comments_per_score'] = features['num_comments'] / (features['score'] + 1)
        features['engagement_velocity'] = features['score'] * features['upvote_ratio'] * features['num_comments']
        
        # Sentiment features
        if 'sentiment_json' in df.columns:
            sentiment_data = df['sentiment_json'].apply(
                lambda x: json.loads(x) if isinstance(x, str) else {'polarity': 0, 'subjectivity': 0}
            )
            features['sentiment_polarity'] = sentiment_data.apply(lambda x: x.get('polarity', 0))
            features['sentiment_subjectivity'] = sentiment_data.apply(lambda x: x.get('subjectivity', 0))
            features['sentiment_intensity'] = features['sentiment_polarity'].abs() * features['sentiment_subjectivity']
        else:
            features['sentiment_polarity'] = 0
            features['sentiment_subjectivity'] = 0
            features['sentiment_intensity'] = 0
        
        # Entity features
        if 'entities_json' in df.columns:
            entities_data = df['entities_json'].apply(
                lambda x: json.loads(x) if isinstance(x, str) else {'teams': [], 'players': []}
            )
            features['num_teams_mentioned'] = entities_data.apply(lambda x: len(x.get('teams', [])))
            features['num_players_mentioned'] = entities_data.apply(lambda x: len(x.get('players', [])))
            features['total_entities'] = features['num_teams_mentioned'] + features['num_players_mentioned']
        else:
            features['num_teams_mentioned'] = 0
            features['num_players_mentioned'] = 0
            features['total_entities'] = 0
        
        # Fill NaN values
        features = features.fillna(0)
        
        return features
    
    def train_ensemble_models(self, historical_data: pd.DataFrame):
        """Train ensemble models (Random Forest + Gradient Boosting)"""
        logger.info("Training ensemble viral prediction models...")
        
        # Extract features
        X = self.extract_features(historical_data)
        
        # Target: engagement score
        y = (
            historical_data.get('score', 0).fillna(0) * 0.4 + 
            historical_data.get('num_comments', 0).fillna(0) * 0.4 + 
            historical_data.get('upvote_ratio', 0.5).fillna(0.5) * 30 * 0.2
        )
        
        # Scale features
        self.scaler = StandardScaler()
        X_scaled = self.scaler.fit_transform(X)
        
        # Split data
        X_train, X_test, y_train, y_test = train_test_split(
            X_scaled, y, test_size=0.2, random_state=42
        )
        
        # Train Random Forest
        self.rf_model = RandomForestRegressor(
            n_estimators=150,
            max_depth=12,
            min_samples_split=5,
            random_state=42,
            n_jobs=-1
        )
        self.rf_model.fit(X_train, y_train)
        rf_score = self.rf_model.score(X_test, y_test)
        
        # Train Gradient Boosting
        self.gb_model = GradientBoostingRegressor(
            n_estimators=100,
            max_depth=8,
            learning_rate=0.1,
            random_state=42
        )
        self.gb_model.fit(X_train, y_train)
        gb_score = self.gb_model.score(X_test, y_test)
        
        logger.info(f"Random Forest R² score: {rf_score:.4f}")
        logger.info(f"Gradient Boosting R² score: {gb_score:.4f}")
        
        # Save models
        os.makedirs(os.path.dirname(self.model_path), exist_ok=True)
        with open(self.model_path, 'wb') as f:
            pickle.dump((self.rf_model, self.gb_model), f)
        with open(self.scaler_path, 'wb') as f:
            pickle.dump(self.scaler, f)
        
        logger.info("Ensemble models trained and saved")
        
        # Feature importance
        feature_names = X.columns
        rf_importances = self.rf_model.feature_importances_
        logger.info("\n=== Feature Importance (Random Forest) ===")
        for name, importance in sorted(zip(feature_names, rf_importances), 
                                      key=lambda x: x[1], reverse=True)[:10]:
            logger.info(f"{name}: {importance:.4f}")
    
    def load_models(self):
        """Load pre-trained models"""
        try:
            with open(self.model_path, 'rb') as f:
                self.rf_model, self.gb_model = pickle.load(f)
            with open(self.scaler_path, 'rb') as f:
                self.scaler = pickle.load(f)
            logger.info("Models loaded successfully")
            return True
        except Exception as e:
            logger.warning(f"Could not load models: {e}")
            return False
    
    def predict_viral_potential(self, data: pd.DataFrame) -> pd.DataFrame:
        """Predict viral potential using ensemble models"""
        if self.rf_model is None or self.gb_model is None:
            if not self.load_models():
                logger.warning("No models available, training on current data...")
                if len(data) >= 20:
                    self.train_ensemble_models(data)
                else:
                    data['viral_score'] = 0.5
                    data['viral_prediction'] = 'medium'
                    return data
        
        # Extract features
        X = self.extract_features(data)
        X_scaled = self.scaler.transform(X)
        
        # Ensemble predictions
        rf_predictions = self.rf_model.predict(X_scaled)
        gb_predictions = self.gb_model.predict(X_scaled)
        
        # Weighted ensemble (60% RF, 40% GB)
        predictions = rf_predictions * 0.6 + gb_predictions * 0.4
        
        # Add predictions to dataframe
        data['viral_score'] = predictions
        
        # Classify viral potential
        data['viral_prediction'] = pd.cut(
            predictions,
            bins=[0, 15, 50, np.inf],
            labels=['low', 'medium', 'high']
        )
        
        return data
    
    def generate_viral_report(self) -> Dict[str, Any]:
        """Generate comprehensive viral trend report with time series forecasting"""
        logger.info("Generating advanced viral trend report...")
        
        try:
            posts_path = f"{self.storage_path}/data/posts"
            post_files = glob.glob(f"{posts_path}/*.json")
            
            if not post_files:
                return self._empty_report()
            
            # Load recent data
            posts_data = []
            seen_ids = set()
            for file in post_files[-30:]:
                with open(file, 'r') as f:
                    for line in f:
                        try:
                            post = json.loads(line)
                            post_id = post.get('id')
                            if post_id and post_id not in seen_ids:
                                posts_data.append(post)
                                seen_ids.add(post_id)
                        except:
                            pass
            
            if not posts_data:
                return self._empty_report()
            
            df = pd.DataFrame(posts_data)
            
            # Predict viral potential
            df_predicted = self.predict_viral_potential(df)
            
            # Time series forecasting
            time_series_forecast = {}
            if 'timestamp' in df.columns and len(df) >= 24:
                try:
                    ts_data = self.forecaster.prepare_time_series(df, 'score')
                    if len(ts_data) > 0:
                        forecast_result = self.forecaster.ensemble_forecast(
                            ts_data['mean'], periods=24
                        )
                        time_series_forecast = {
                            'next_24h_forecast': forecast_result['forecast'],
                            'models_used': forecast_result['models_used'],
                            'forecast_metadata': forecast_result['metadata']
                        }
                except Exception as e:
                    logger.warning(f"Time series forecasting failed: {e}")
            
            # Growth analysis
            growth_metrics = {}
            if 'timestamp' in df.columns and len(df) >= 48:
                try:
                    df['timestamp_dt'] = pd.to_datetime(df['timestamp'], errors='coerce')
                    df = df.sort_values('timestamp_dt')
                    df = df.set_index('timestamp_dt')
                    hourly_activity = df['score'].resample('1H').sum()
                    growth_metrics = self.growth_analyzer.calculate_growth_rate(hourly_activity)
                except Exception as e:
                    logger.warning(f"Growth analysis failed: {e}")
            
            # Top viral predictions
            df_predicted['combined_score'] = (
                df_predicted['viral_score'] * 100 +
                df_predicted.get('score', 0) * 0.3 +
                df_predicted.get('num_comments', 0) * 0.5
            )
            
            df_predicted = df_predicted.sort_values('combined_score', ascending=False)
            df_predicted = df_predicted.drop_duplicates(subset=['title'], keep='first')
            
            top_viral = df_predicted.head(15)[
                ['title', 'viral_score', 'viral_prediction', 'author', 'score', 'num_comments']
            ].to_dict('records')
            
            # Trending entities with growth
            trending_entities = self.growth_analyzer.detect_trending_topics(df, min_mentions=2)
            
            # Separate teams and players
            trending_teams = [e for e in trending_entities if e['type'] == 'team'][:10]
            trending_players = [e for e in trending_entities if e['type'] == 'player'][:10]
            
            # Compile report
            report = {
                'timestamp': datetime.now().isoformat(),
                'total_posts_analyzed': len(df),
                'analysis_timeframe': {
                    'start': df['timestamp'].min() if 'timestamp' in df else None,
                    'end': df['timestamp'].max() if 'timestamp' in df else None
                },
                'top_viral_predictions': top_viral,
                'trending_teams': trending_teams,
                'trending_players': trending_players,
                'time_series_forecast': time_series_forecast,
                'growth_metrics': growth_metrics,
                'model_info': {
                    'ensemble': ['RandomForest', 'GradientBoosting'],
                    'time_series': ['ARIMA', 'ExponentialSmoothing', 'Prophet'] if PROPHET_AVAILABLE else ['ARIMA', 'ExponentialSmoothing']
                }
            }
            
            # Save report
            report_path = f"{self.storage_path}/results/viral_predictions.json"
            os.makedirs(os.path.dirname(report_path), exist_ok=True)
            with open(report_path, 'w') as f:
                json.dump(report, f, indent=2)
            
            # Save growth cache
            with open(self.growth_cache_path, 'w') as f:
                json.dump(growth_metrics, f, indent=2)
            
            logger.info("Advanced viral report generated successfully")
            logger.info(f"Predictions: {len(top_viral)}, Teams: {len(trending_teams)}, Players: {len(trending_players)}")
            
            return report
            
        except Exception as e:
            logger.error(f"Error generating viral report: {e}", exc_info=True)
            return self._empty_report(error=str(e))
    
    def _empty_report(self, error: str = None) -> Dict[str, Any]:
        """Return empty report template"""
        report = {
            'timestamp': datetime.now().isoformat(),
            'total_posts_analyzed': 0,
            'top_viral_predictions': [],
            'trending_teams': [],
            'trending_players': [],
            'time_series_forecast': {},
            'growth_metrics': {},
            'model_info': {}
        }
        if error:
            report['error'] = error
        return report


def main():
    """Main entry point for periodic prediction"""
    import time
    
    predictor = ViralTrendPredictor()
    
    logger.info("Starting enhanced ML prediction service...")
    
    while True:
        try:
            report = predictor.generate_viral_report()
            logger.info(f"✅ Generated report with {len(report['top_viral_predictions'])} predictions")
            
            if report.get('time_series_forecast'):
                logger.info(f"📈 Time series forecast: {len(report['time_series_forecast'].get('next_24h_forecast', []))} hours ahead")
            
            if report.get('growth_metrics'):
                growth = report['growth_metrics'].get('growth_rate', 0)
                logger.info(f"📊 Growth rate: {growth*100:.2f}%")
            
            # Sleep for 5 minutes
            time.sleep(300)
            
        except Exception as e:
            logger.error(f"Error in prediction loop: {e}", exc_info=True)
            time.sleep(60)


if __name__ == "__main__":
    main()
