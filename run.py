from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime
import json
import os

# Initialize Flask app
app = Flask(__name__)
app.config.from_object('config.DevelopmentConfig')

# Enable CORS for all routes
CORS(app, origins=["http://localhost:3000", "http://192.168.1.100:5000", "exp://*"])

# Sample data storage (in production, use a database)
water_quality_data = [
    {
        "id": 1,
        "location": "Zone A - Residential Area",
        "ph": 7.2,
        "turbidity": 2.1,
        "chlorine": 0.5,
        "temperature": 25.0,
        "tds": 120,
        "conductivity": 200,
        "timestamp": "2024-01-15 10:30:00",
        "status": "Safe",
        "color": "#28a745"
    },
    {
        "id": 2,
        "location": "Zone B - Industrial Area", 
        "ph": 6.8,
        "turbidity": 5.3,
        "chlorine": 0.2,
        "temperature": 26.5,
        "tds": 350,
        "conductivity": 450,
        "timestamp": "2024-01-15 11:15:00",
        "status": "Warning",
        "color": "#ffc107"
    },
    {
        "id": 3,
        "location": "Zone C - Commercial Area",
        "ph": 8.1,
        "turbidity": 1.8,
        "chlorine": 0.8,
        "temperature": 24.2,
        "tds": 180,
        "conductivity": 220,
        "timestamp": "2024-01-15 12:00:00",
        "status": "Safe",
        "color": "#28a745"
    }
]

# User database
users = {
    "dho1": {
        "password": "dho123", 
        "role": "dho", 
        "name": "District Health Officer",
        "email": "dho@jalrakshak.gov"
    },
    "municipal1": {
        "password": "password123", 
        "role": "municipal", 
        "name": "Municipal Water Officer",
        "email": "municipal@jalrakshak.gov"
    },
    "admin": {
        "password": "admin123", 
        "role": "admin", 
        "name": "System Administrator",
        "email": "admin@jalrakshak.gov"
    }
}

# Reports database
reports = [
    {
        "id": 1,
        "title": "Monthly Water Quality Report - January 2024",
        "type": "monthly",
        "date": "2024-01-15",
        "status": "Completed",
        "generated_by": "dho1",
        "file_url": "/reports/monthly_jan_2024.pdf"
    },
    {
        "id": 2, 
        "title": "Water Contamination Alert - Zone B",
        "type": "alert",
        "date": "2024-01-10",
        "status": "Under Review",
        "generated_by": "municipal1",
        "file_url": "/reports/alert_zone_b.pdf"
    },
    {
        "id": 3,
        "title": "Weekly Monitoring Report - Week 2",
        "type": "weekly", 
        "date": "2024-01-08",
        "status": "Completed",
        "generated_by": "dho1",
        "file_url": "/reports/weekly_week2.pdf"
    }
]

# Health check endpoint
@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint to verify backend is running"""
    return jsonify({
        "status": "healthy",
        "service": "JalRakshak Backend API",
        "version": "1.0.0",
        "timestamp": datetime.now().isoformat(),
        "endpoints_available": [
            "/health",
            "/api/auth/login", 
            "/api/water-quality",
            "/api/reports"
        ]
    })

# Authentication endpoints
@app.route('/api/auth/login', methods=['POST'])
def login():
    """User login endpoint"""
    try:
        # Check if request has JSON data
        if not request.is_json:
            return jsonify({
                "success": False,
                "error": "Missing JSON in request"
            }), 400
        
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')
        
        print(f"🔐 Login attempt for user: {username}")
        
        # Validate input
        if not username or not password:
            return jsonify({
                "success": False,
                "error": "Username and password are required"
            }), 400
        
        # Check if user exists and password matches
        user = users.get(username)
        if user and user['password'] == password:
            print(f"✅ Login successful for: {username}")
            return jsonify({
                "success": True,
                "user": {
                    "username": username,
                    "name": user['name'],
                    "role": user['role'],
                    "email": user['email']
                },
                "message": "Login successful",
                "token": f"demo-token-{username}-{datetime.now().timestamp()}"
            })
        else:
            print(f"❌ Login failed for: {username}")
            return jsonify({
                "success": False,
                "error": "Invalid username or password"
            }), 401
            
    except Exception as e:
        print(f"💥 Login error: {str(e)}")
        return jsonify({
            "success": False,
            "error": f"Server error: {str(e)}"
        }), 500

# Water quality data endpoints
@app.route('/api/water-quality', methods=['GET'])
def get_water_quality():
    """Get all water quality data"""
    try:
        print("📊 Fetching water quality data...")
        return jsonify({
            "success": True,
            "data": water_quality_data,
            "count": len(water_quality_data),
            "timestamp": datetime.now().isoformat()
        })
    except Exception as e:
        print(f"💥 Error fetching water quality: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/water-quality', methods=['POST'])
def add_water_quality():
    """Add new water quality reading"""
    try:
        if not request.is_json:
            return jsonify({
                "success": False,
                "error": "Missing JSON in request"
            }), 400
            
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['location', 'ph', 'turbidity', 'chlorine', 'temperature']
        for field in required_fields:
            if field not in data:
                return jsonify({
                    "success": False,
                    "error": f"Missing required field: {field}"
                }), 400
        
        # Determine status based on water quality parameters
        ph = data.get('ph', 7)
        turbidity = data.get('turbidity', 0)
        chlorine = data.get('chlorine', 0)
        
        if 6.5 <= ph <= 8.5 and turbidity <= 5 and 0.2 <= chlorine <= 4:
            status = "Safe"
            color = "#28a745"
        elif 6.0 <= ph <= 9.0 and turbidity <= 10 and chlorine <= 5:
            status = "Warning" 
            color = "#ffc107"
        else:
            status = "Critical"
            color = "#dc3545"
        
        # Create new entry
        new_entry = {
            "id": len(water_quality_data) + 1,
            "location": data.get('location'),
            "ph": data.get('ph'),
            "turbidity": data.get('turbidity'),
            "chlorine": data.get('chlorine'),
            "temperature": data.get('temperature'),
            "tds": data.get('tds', 0),
            "conductivity": data.get('conductivity', 0),
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "status": status,
            "color": color,
            "added_by": data.get('added_by', 'system')
        }
        
        water_quality_data.append(new_entry)
        
        print(f"✅ New water quality data added for: {new_entry['location']}")
        
        return jsonify({
            "success": True,
            "message": "Water quality data added successfully",
            "data": new_entry
        })
        
    except Exception as e:
        print(f"💥 Error adding water quality: {str(e)}")
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/water-quality/<int:reading_id>', methods=['GET'])
def get_water_quality_by_id(reading_id):
    """Get specific water quality reading by ID"""
    try:
        reading = next((item for item in water_quality_data if item['id'] == reading_id), None)
        
        if reading:
            return jsonify({
                "success": True,
                "data": reading
            })
        else:
            return jsonify({
                "success": False,
                "error": "Reading not found"
            }), 404
            
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

# Reports endpoints
@app.route('/api/reports', methods=['GET'])
def get_reports():
    """Get all reports"""
    try:
        return jsonify({
            "success": True,
            "reports": reports,
            "count": len(reports)
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

@app.route('/api/reports/generate', methods=['POST'])
def generate_report():
    """Generate a new report"""
    try:
        if not request.is_json:
            return jsonify({
                "success": False,
                "error": "Missing JSON in request"
            }), 400
            
        data = request.get_json()
        
        new_report = {
            "id": len(reports) + 1,
            "title": data.get('title', 'New Report'),
            "type": data.get('type', 'general'),
            "date": datetime.now().strftime("%Y-%m-%d"),
            "status": "Generated",
            "generated_by": data.get('generated_by', 'system'),
            "file_url": f"/reports/report_{len(reports) + 1}.pdf"
        }
        
        reports.append(new_report)
        
        return jsonify({
            "success": True,
            "message": "Report generated successfully",
            "report": new_report
        })
        
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

# Statistics endpoint
@app.route('/api/statistics', methods=['GET'])
def get_statistics():
    """Get system statistics"""
    try:
        total_readings = len(water_quality_data)
        safe_readings = len([r for r in water_quality_data if r['status'] == 'Safe'])
        warning_readings = len([r for r in water_quality_data if r['status'] == 'Warning'])
        critical_readings = len([r for r in water_quality_data if r['status'] == 'Critical'])
        
        return jsonify({
            "success": True,
            "statistics": {
                "total_readings": total_readings,
                "safe_readings": safe_readings,
                "warning_readings": warning_readings,
                "critical_readings": critical_readings,
                "safe_percentage": round((safe_readings / total_readings) * 100, 2) if total_readings > 0 else 0,
                "zones_monitored": len(set([r['location'] for r in water_quality_data])),
                "total_reports": len(reports),
                "system_uptime": "99.8%"
            }
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

# Root endpoint
@app.route('/')
def index():
    """Root endpoint with API information"""
    return jsonify({
        "message": "🚰 JalRakshak Water Quality Monitoring API",
        "version": "1.0.0",
        "status": "running",
        "endpoints": {
            "health": "/health",
            "authentication": "/api/auth/login",
            "water_quality": "/api/water-quality",
            "reports": "/api/reports",
            "statistics": "/api/statistics"
        },
        "timestamp": datetime.now().isoformat()
    })

# Error handlers
@app.errorhandler(404)
def not_found(error):
    return jsonify({
        "success": False,
        "error": "Endpoint not found"
    }), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({
        "success": False,
        "error": "Internal server error"
    }), 500

if __name__ == '__main__':
    print("🚀 Starting JalRakshak Backend Server...")
    print("=" * 50)
    print("📊 Service: Water Quality Monitoring System")
    print("🌐 Environment: Development")
    print("🛠️  Mode: Debug")
    print("=" * 50)
    print("\n📡 Available Endpoints:")
    print("   GET  /health              - Health check")
    print("   POST /api/auth/login      - User login")
    print("   GET  /api/water-quality   - Get water quality data")
    print("   POST /api/water-quality   - Add new reading")
    print("   GET  /api/reports         - Get reports")
    print("   GET  /api/statistics      - Get statistics")
    print("\n🔐 Test Accounts:")
    print("   👤 dho1 / dho123")
    print("   🏢 municipal1 / password123")
    print("   👨‍💼 admin / admin123")
    print("\n📍 Server running at:")
    print("   Local: http://localhost:5000")
    print("   Network: http://YOUR_IP:5000")
    print("   Health Check: http://localhost:5000/health")
    print("\n⚡ Starting server...\n")
    
    app.run(host='0.0.0.0', port=5000, debug=True)