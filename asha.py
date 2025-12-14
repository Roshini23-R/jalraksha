from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
import os
from datetime import datetime
from app import db
from app.models import Submission, Area, User, Notification
import uuid

asha_bp = Blueprint('asha', __name__)

def allowed_file(filename):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in current_app.config['ALLOWED_EXTENSIONS']

def analyze_water_quality(image_path):
    """
    Simple water quality analysis based on image characteristics
    In a real application, you would integrate with an ML model
    """
    # This is a placeholder implementation
    # You can replace this with actual ML model inference
    import random
    return 'ALERT' if random.random() > 0.7 else 'SAFE'

@asha_bp.route('/submit', methods=['POST'])
@jwt_required()
def submit_data():
    try:
        current_user = get_jwt_identity()
        
        # Check if user is ASHA worker
        if current_user['role'] != 'ASHA':
            return jsonify({'success': False, 'error': 'Only ASHA workers can submit data'}), 403
        
        # Get form data
        area_id = request.form.get('area_id')
        strip_number = request.form.get('strip_number')
        notes = request.form.get('notes', '')
        
        # Validate required fields
        if not area_id or not strip_number:
            return jsonify({'success': False, 'error': 'Area and strip number are required'}), 400
        
        # Check file
        if 'image' not in request.files:
            return jsonify({'success': False, 'error': 'No image file provided'}), 400
        
        file = request.files['image']
        if file.filename == '':
            return jsonify({'success': False, 'error': 'No image selected'}), 400
        
        if file and allowed_file(file.filename):
            # Generate unique filename
            filename = secure_filename(file.filename)
            unique_filename = f"{uuid.uuid4()}_{filename}"
            file_path = os.path.join(current_app.config['UPLOAD_FOLDER'], unique_filename)
            file.save(file_path)
            
            # Analyze water quality
            water_quality_status = analyze_water_quality(file_path)
            
            # Create submission
            submission = Submission(
                asha_user_id=current_user['id'],
                area_id=int(area_id),
                strip_number=strip_number,
                image_url=unique_filename,
                water_quality_status=water_quality_status,
                notes=notes
            )
            
            db.session.add(submission)
            db.session.commit()
            
            # Trigger alert if water quality is poor
            if water_quality_status == 'ALERT':
                trigger_water_quality_alert(submission)
            
            return jsonify({
                'success': True,
                'message': 'Data submitted successfully',
                'submission': submission.to_dict()
            }), 201
        
        else:
            return jsonify({'success': False, 'error': 'Invalid file type'}), 400
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

def trigger_water_quality_alert(submission):
    """Trigger alerts for poor water quality"""
    try:
        # Get DHO and Municipal users in the same district
        alert_users = User.query.filter(
            (User.role.in_(['DHO', 'MUNICIPAL'])) &
            (User.district == submission.area.district)
        ).all()
        
        for user in alert_users:
            notification = Notification(
                user_id=user.id,
                title='Water Quality Alert',
                message=f'Poor water quality detected in {submission.area.name}. Strip: {submission.strip_number}',
                type='ALERT'
            )
            db.session.add(notification)
        
        db.session.commit()
    except Exception as e:
        print(f"Error triggering alert: {e}")

@asha_bp.route('/submissions', methods=['GET'])
@jwt_required()
def get_my_submissions():
    try:
        current_user = get_jwt_identity()
        
        submissions = Submission.query.filter_by(
            asha_user_id=current_user['id']
        ).order_by(Submission.submitted_at.desc()).all()
        
        return jsonify({
            'success': True,
            'submissions': [sub.to_dict() for sub in submissions]
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@asha_bp.route('/areas', methods=['GET'])
@jwt_required()
def get_areas():
    try:
        areas = Area.query.all()
        return jsonify({
            'success': True,
            'areas': [area.to_dict() for area in areas]
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500