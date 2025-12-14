from app import create_app, db
from app.models import User, Area

def create_sample_data():
    app = create_app()
    
    with app.app_context():
        # Clear existing data
        db.drop_all()
        db.create_all()
        
        # Create sample users
        users = [
            User(username='asha1', role='ASHA', district='Sample District', municipality='Sample Municipality'),
            User(username='dho1', role='DHO', district='Sample District'),
            User(username='municipal1', role='MUNICIPAL', district='Sample District', municipality='Sample Municipality'),
        ]
        
        for user in users:
            user.set_password('password123')
            db.session.add(user)
        
        # Create sample areas
        areas = [
            Area(name='Area 1', district='Sample District', municipality='Sample Municipality', population=5000),
            Area(name='Area 2', district='Sample District', municipality='Sample Municipality', population=7500),
            Area(name='Area 3', district='Sample District', municipality='Sample Municipality', population=3000),
            Area(name='Area 4', district='Sample District', municipality='Sample Municipality', population=6000),
        ]
        
        for area in areas:
            db.session.add(area)
        
        db.session.commit()
        print("Sample data created successfully!")
        print("Sample users:")
        print("ASHA Worker: username='asha1', password='password123'")
        print("DHO: username='dho1', password='password123'")
        print("Municipal: username='municipal1', password='password123'")

if __name__ == '__main__':
    create_sample_data()