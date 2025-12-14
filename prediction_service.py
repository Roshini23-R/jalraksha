import numpy as np
from datetime import datetime, timedelta
from app.models import db, SymptomReport, WaterTest, Village, Alert

class RiskPredictor:
    def __init__(self):
        self.risk_thresholds = {
            'low': 30,
            'medium': 50,
            'high': 70,
            'critical': 85
        }
    
    def calculate_village_risk(self, village_id):
        """
        Calculate risk score for a village (0-100)
        """
        village = Village.query.get(village_id)
        if not village:
            return 0
        
        risk_factors = []
        weights = []
        
        # Factor 1: Recent symptom reports (last 7 days)
        recent_reports = SymptomReport.query.filter(
            SymptomReport.village_id == village_id,
            SymptomReport.report_date >= datetime.now().date() - timedelta(days=7)
        ).all()
        
        if recent_reports:
            total_recent_cases = sum(report.total_cases for report in recent_reports)
            # Normalize by population (assume 1000 if not set)
            pop_factor = village.population or 1000
            symptom_score = min(100, (total_recent_cases / pop_factor) * 1000)
            risk_factors.append(symptom_score)
            weights.append(0.5)  # 50% weight
        
        # Factor 2: Recent water contamination (last 3 days)
        recent_water_tests = WaterTest.query.filter(
            WaterTest.village_id == village_id,
            WaterTest.test_date >= datetime.now() - timedelta(days=3),
            WaterTest.result.in_(['positive', 'contaminated', 'high'])
        ).count()
        
        water_score = min(100, recent_water_tests * 25)  # 25 points per failed test
        risk_factors.append(water_score)
        weights.append(0.3)  # 30% weight
        
        # Factor 3: Historical risk (base risk)
        base_risk = 10  # Base risk for all villages
        risk_factors.append(base_risk)
        weights.append(0.2)  # 20% weight
        
        # Calculate weighted average
        if risk_factors and weights:
            total_risk = sum(f * w for f, w in zip(risk_factors, weights)) / sum(weights)
        else:
            total_risk = 0
        
        return round(total_risk, 2)
    
    def get_risk_level(self, risk_score):
        """Convert risk score to level"""
        if risk_score >= self.risk_thresholds['critical']:
            return 'critical'
        elif risk_score >= self.risk_thresholds['high']:
            return 'high'
        elif risk_score >= self.risk_thresholds['medium']:
            return 'medium'
        else:
            return 'low'
    
    def update_all_villages_risk(self):
        """Update risk scores for all villages"""
        villages = Village.query.all()
        for village in villages:
            new_risk = self.calculate_village_risk(village.id)
            village.risk_score = new_risk
            village.last_risk_update = datetime.now()
        
        db.session.commit()
        return len(villages)

# Global predictor instance
predictor = RiskPredictor()