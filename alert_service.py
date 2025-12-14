from datetime import datetime
from app.models import db, Alert, Village
from .prediction_service import predictor

class AlertService:
    def create_alert(self, village_id, risk_score, triggered_by):
        """
        Create a new alert based on risk score
        """
        village = Village.query.get(village_id)
        if not village:
            return None
        
        risk_level = predictor.get_risk_level(risk_score)
        
        # Check if similar active alert already exists
        existing_alert = Alert.query.filter_by(
            village_id=village_id,
            alert_type=risk_level,
            is_active=True
        ).first()
        
        if existing_alert:
            return existing_alert
        
        # Create new alert
        alert_data = {
            'low': {
                'title': 'Low Risk Advisory',
                'message': f'Monitor water sources in {village.name}. No immediate action required.'
            },
            'medium': {
                'title': 'Medium Risk Warning',
                'message': f'Increased health risks detected in {village.name}. Advise caution with water consumption and monitor symptoms.'
            },
            'high': {
                'title': 'HIGH RISK ALERT - Water Contamination Suspected',
                'message': f'HIGH RISK: Suspected water contamination in {village.name}. Test water sources immediately and advise boiling water.'
            },
            'critical': {
                'title': 'CRITICAL OUTBREAK ALERT - IMMEDIATE ACTION REQUIRED',
                'message': f'CRITICAL: Suspected disease outbreak in {village.name}. Implement emergency measures: 1) Test all water sources 2) Distribute chlorine tablets 3) Alert community to boil water 4) Prepare medical response.'
            }
        }
        
        alert_info = alert_data.get(risk_level, alert_data['low'])
        
        alert = Alert(
            village_id=village_id,
            alert_type=risk_level,
            title=alert_info['title'],
            message=alert_info['message'],
            risk_score=risk_score,
            triggered_by=triggered_by,
            is_active=True
        )
        
        db.session.add(alert)
        db.session.commit()
        
        return alert
    
    def check_and_create_alerts(self):
        """
        Check all villages and create alerts for high-risk ones
        """
        villages = Village.query.all()
        new_alerts = []
        
        for village in villages:
            risk_score = village.risk_score or predictor.calculate_village_risk(village.id)
            
            if risk_score >= predictor.risk_thresholds['medium']:
                alert = self.create_alert(
                    village.id, 
                    risk_score, 
                    'automated_risk_assessment'
                )
                if alert:
                    new_alerts.append(alert)
        
        return new_alerts

# Global alert service instance
alert_service = AlertService()