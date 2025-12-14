from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, create_access_token
from app import db
from app.models import User, Village, SymptomReport, WaterTest, Alert
from app.auth import authenticate_user, create_user
from app.services.prediction_service import predictor
from app.services.alert_service import alert_service
from datetime import datetime, date, timedelta

# Create Blueprints
root_bp = Blueprint('root', __name__)
auth_bp = Blueprint('auth', __name__)
reports_bp = Blueprint('reports', __name__)
alerts_bp = Blueprint('alerts', __name__)
water_bp = Blueprint('water', __name__)
dashboard_bp = Blueprint('dashboard', __name__)

# Root Routes
@root_bp.route('/', methods=['GET'])
def root():
    return jsonify({
        'message': 'ASHA Health Monitoring System API',
        'version': '1.0',
        'endpoints': {
            'auth': '/api/auth/login',
            'reports': '/api/reports/symptoms',
            'alerts': '/api/alerts/',
            'water': '/api/water/tests',
            'dashboard': '/api/dashboard/overview'
        }
    })

@root_bp.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'timestamp': datetime.utcnow().isoformat()})

# Auth Routes
@auth_bp.route('/login', methods=['GET','POST'])
def login():
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        username = data.get('username')
        password = data.get('password')
        role = data.get('role')
        
        if not all([username, password, role]):
            return jsonify({'error': 'Missing required fields'}), 400
        
        token = authenticate_user(username, password, role)
        
        if token:
            return jsonify({
                'access_token': token,
                'message': 'Login successful'
            })
        else:
            return jsonify({'error': 'Invalid credentials or role'}), 401
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/register', methods=['GET','POST'])
def register():
    try:
        data = request.get_json()
        
        user, error = create_user(
            username=data.get('username'),
            password=data.get('password'),
            role=data.get('role'),
            full_name=data.get('full_name'),
            phone=data.get('phone'),
            village_id=data.get('village_id')
        )
        
        if error:
            return jsonify({'error': error}), 400
        
        db.session.add(user)
        db.session.commit()
        
        return jsonify({
            'message': 'User created successfully',
            'user': user.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# Reports Routes
@reports_bp.route('/symptoms', methods=['GET','POST'])
@jwt_required()
def report_symptoms():
    try:
        current_user = get_jwt_identity()
        data = request.get_json()
        
        # Validate ASHA worker role
        if current_user['role'] != 'asha_worker':
            return jsonify({'error': 'Only ASHA workers can report symptoms'}), 403
        
        report = SymptomReport(
            user_id=current_user['user_id'],
            village_id=current_user.get('village_id') or data.get('village_id'),
            diarrhea_cases=data.get('diarrhea_cases', 0),
            vomiting_cases=data.get('vomiting_cases', 0),
            fever_cases=data.get('fever_cases', 0),
            jaundice_cases=data.get('jaundice_cases', 0),
            other_cases=data.get('other_cases', 0),
            location=data.get('location', ''),
            notes=data.get('notes', ''),
            report_date=data.get('report_date') or date.today()
        )
        
        db.session.add(report)
        db.session.commit()
        
        # Update risk score and check for alerts
        village_id = report.village_id
        risk_score = predictor.calculate_village_risk(village_id)
        
        # Update village risk score
        village = Village.query.get(village_id)
        village.risk_score = risk_score
        village.last_risk_update = datetime.now()
        
        # Create alert if needed
        if risk_score >= predictor.risk_thresholds['medium']:
            alert_service.create_alert(village_id, risk_score, 'symptom_report')
        
        db.session.commit()
        
        return jsonify({
            'message': 'Symptoms reported successfully',
            'report': report.to_dict(),
            'updated_risk_score': risk_score
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@reports_bp.route('/symptoms/<int:village_id>', methods=['GET'])
@jwt_required()
def get_village_symptoms(village_id):
    try:
        days = request.args.get('days', 7, type=int)
        
        start_date = datetime.now().date() - timedelta(days=days)
        reports = SymptomReport.query.filter(
            SymptomReport.village_id == village_id,
            SymptomReport.report_date >= start_date
        ).order_by(SymptomReport.report_date.desc()).all()
        
        return jsonify({
            'reports': [report.to_dict() for report in reports]
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Water Test Routes
@water_bp.route('/tests', methods=['GET','POST'])
@jwt_required()
def submit_water_test():
    try:
        current_user = get_jwt_identity()
        data = request.get_json()
        
        # Validate PHED engineer role
        if current_user['role'] not in ['phed_engineer', 'asha_worker']:
            return jsonify({'error': 'Only PHED engineers or ASHA workers can submit water tests'}), 403
        
        test = WaterTest(
            user_id=current_user['user_id'],
            village_id=data.get('village_id'),
            water_source=data.get('water_source'),
            test_type=data.get('test_type'),
            result=data.get('result'),
            location_lat=data.get('location_lat'),
            location_lng=data.get('location_lng'),
            notes=data.get('notes', '')
        )
        
        db.session.add(test)
        db.session.commit()
        
        # Update risk if test indicates contamination
        if test.result.lower() in ['positive', 'contaminated', 'high']:
            risk_score = predictor.calculate_village_risk(test.village_id)
            village = Village.query.get(test.village_id)
            village.risk_score = risk_score
            village.last_risk_update = datetime.now()
            
            # Create alert for contamination
            alert_service.create_alert(test.village_id, risk_score, 'water_contamination')
            
            db.session.commit()
        
        return jsonify({
            'message': 'Water test submitted successfully',
            'test': test.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@water_bp.route('/tests/<int:village_id>', methods=['GET','POST'])
@jwt_required()
def get_village_water_tests(village_id):
    try:
        days = request.args.get('days', 30, type=int)
        
        start_date = datetime.now() - timedelta(days=days)
        tests = WaterTest.query.filter(
            WaterTest.village_id == village_id,
            WaterTest.test_date >= start_date
        ).order_by(WaterTest.test_date.desc()).all()
        
        return jsonify({
            'tests': [test.to_dict() for test in tests]
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Alert Routes
@alerts_bp.route('/', methods=['GET','POST'])
@jwt_required()
def get_alerts():
    try:
        current_user = get_jwt_identity()
        village_id = request.args.get('village_id')
        active_only = request.args.get('active_only', 'true').lower() == 'true'
        
        query = Alert.query
        
        if village_id:
            query = query.filter(Alert.village_id == village_id)
        elif current_user['role'] == 'asha_worker' and current_user.get('village_id'):
            query = query.filter(Alert.village_id == current_user['village_id'])
        
        if active_only:
            query = query.filter(Alert.is_active == True)
        
        alerts = query.order_by(Alert.created_at.desc()).all()
        
        return jsonify({
            'alerts': [alert.to_dict() for alert in alerts]
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@alerts_bp.route('/<int:alert_id>/acknowledge', methods=['GET','POST'])
@jwt_required()
def acknowledge_alert(alert_id):
    try:
        current_user = get_jwt_identity()
        
        alert = Alert.query.get(alert_id)
        if not alert:
            return jsonify({'error': 'Alert not found'}), 404
        
        alert.acknowledged_by = current_user['user_id']
        alert.acknowledged_at = datetime.now()
        alert.is_active = False
        
        db.session.commit()
        
        return jsonify({
            'message': 'Alert acknowledged successfully',
            'alert': alert.to_dict()
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# Dashboard Routes
@dashboard_bp.route('/overview', methods=['GET','POST'])
@jwt_required()
def get_dashboard_overview():
    try:
        current_user = get_jwt_identity()
        
        # Get statistics based on user role
        if current_user['role'] in ['health_officer', 'admin']:
            # System-wide overview for officers/admins
            total_villages = Village.query.count()
            total_reports_today = SymptomReport.query.filter(
                SymptomReport.report_date == date.today()
            ).count()
            active_alerts = Alert.query.filter_by(is_active=True).count()
            high_risk_villages = Village.query.filter(
                Village.risk_score >= predictor.risk_thresholds['high']
            ).count()
            
            overview = {
                'total_villages': total_villages,
                'reports_today': total_reports_today,
                'active_alerts': active_alerts,
                'high_risk_villages': high_risk_villages
            }
            
        else:
            # Village-specific overview for ASHA workers and PHED engineers
            village_id = current_user.get('village_id')
            if not village_id:
                return jsonify({'error': 'Village not assigned'}), 400
            
            village = Village.query.get(village_id)
            reports_today = SymptomReport.query.filter(
                SymptomReport.village_id == village_id,
                SymptomReport.report_date == date.today()
            ).count()
            village_alerts = Alert.query.filter(
                Alert.village_id == village_id,
                Alert.is_active == True
            ).count()
            
            overview = {
                'village': village.to_dict(),
                'reports_today': reports_today,
                'active_alerts': village_alerts
            }
        
        return jsonify(overview)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@dashboard_bp.route('/villages', methods=['GET','POST'])
@jwt_required()
def get_villages():
    try:
        villages = Village.query.all()
        
        return jsonify({
            'villages': [village.to_dict() for village in villages]
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@dashboard_bp.route('/risk-map', methods=['GET','POST'])
@jwt_required()
def get_risk_map():
    try:
        villages = Village.query.all()
        
        risk_data = []
        for village in villages:
            risk_data.append({
                'id': village.id,
                'name': village.name,
                'latitude': village.latitude,
                'longitude': village.longitude,
                'risk_score': village.risk_score or 0,
                'risk_level': predictor.get_risk_level(village.risk_score or 0),
                'population': village.population
            })
        
        return jsonify({'risk_map': risk_data})
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Admin Routes
@dashboard_bp.route('/admin/update-risks', methods=['POST'])
@jwt_required()
def update_all_risks():
    try:
        current_user = get_jwt_identity()
        
        if current_user['role'] != 'admin':
            return jsonify({'error': 'Admin access required'}), 403
        
        updated_count = predictor.update_all_villages_risk()
        new_alerts = alert_service.check_and_create_alerts()
        
        return jsonify({
            'message': f'Updated risk scores for {updated_count} villages',
            'alerts_created': len(new_alerts)
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500