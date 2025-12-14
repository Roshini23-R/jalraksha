from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func, and_
from datetime import datetime, timedelta
from app import db
from app.models import Submission, Area, User, Notification

dashboard_bp = Blueprint('dashboard', __name__)

@dashboard_bp.route('/data', methods=['GET'])
@jwt_required()
def get_dashboard_data():
    try:
        current_user = get_jwt_identity()
        user_role = current_user['role']
        
        if user_role == 'ASHA':
            return jsonify({'success': False, 'error': 'Access denied'}), 403
        
        # Base query filtered by user's district
        base_query = Submission.query.join(Area)
        
        if user_role == 'DHO':
            base_query = base_query.filter(Area.district == current_user.get('district'))
        elif user_role == 'MUNICIPAL':
            base_query = base_query.filter(
                and_(
                    Area.district == current_user.get('district'),
                    Area.municipality == current_user.get('municipality')
                )
            )
        
        # Get summary statistics
        total_submissions = base_query.count()
        safe_submissions = base_query.filter_by(water_quality_status='SAFE').count()
        alert_submissions = base_query.filter_by(water_quality_status='ALERT').count()
        
        # Recent submissions (last 7 days)
        seven_days_ago = datetime.utcnow() - timedelta(days=7)
        recent_submissions = base_query.filter(
            Submission.submitted_at >= seven_days_ago
        ).order_by(Submission.submitted_at.desc()).limit(10).all()
        
        # Water quality trends (last 30 days)
        thirty_days_ago = datetime.utcnow() - timedelta(days=30)
        trends_data = db.session.query(
            func.date(Submission.submitted_at).label('date'),
            func.count(Submission.id).label('total'),
            func.sum(func.case((Submission.water_quality_status == 'SAFE', 1), else_=0)).label('safe'),
            func.sum(func.case((Submission.water_quality_status == 'ALERT', 1), else_=0)).label('alert')
        ).filter(
            Submission.submitted_at >= thirty_days_ago
        ).group_by(func.date(Submission.submitted_at)).all()
        
        # Area-wise data
        area_data = db.session.query(
            Area.name,
            func.count(Submission.id).label('total'),
            func.sum(func.case((Submission.water_quality_status == 'SAFE', 1), else_=0)).label('safe'),
            func.sum(func.case((Submission.water_quality_status == 'ALERT', 1), else_=0)).label('alert')
        ).join(Submission).group_by(Area.id, Area.name).all()
        
        return jsonify({
            'success': True,
            'dashboard_data': {
                'summary': {
                    'total_submissions': total_submissions,
                    'safe_count': safe_submissions,
                    'alert_count': alert_submissions,
                    'safe_percentage': round((safe_submissions / total_submissions * 100), 2) if total_submissions > 0 else 0
                },
                'recent_submissions': [sub.to_dict() for sub in recent_submissions],
                'quality_trends': [
                    {
                        'date': trend.date.isoformat(),
                        'total': trend.total,
                        'safe': trend.safe,
                        'alert': trend.alert
                    } for trend in trends_data
                ],
                'area_data': [
                    {
                        'area_name': area.name,
                        'total': area.total,
                        'safe': area.safe,
                        'alert': area.alert
                    } for area in area_data
                ]
            }
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@dashboard_bp.route('/areas', methods=['GET'])
@jwt_required()
def get_all_areas():
    try:
        current_user = get_jwt_identity()
        
        areas_query = Area.query
        if current_user['role'] == 'DHO':
            areas_query = areas_query.filter_by(district=current_user.get('district'))
        elif current_user['role'] == 'MUNICIPAL':
            areas_query = areas_query.filter_by(
                district=current_user.get('district'),
                municipality=current_user.get('municipality')
            )
        
        areas = areas_query.all()
        
        return jsonify({
            'success': True,
            'areas': [area.to_dict() for area in areas]
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500