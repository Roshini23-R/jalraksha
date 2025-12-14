import os
import secrets
from PIL import Image
from datetime import datetime

def allowed_file(filename):
    allowed_extensions = {'png', 'jpg', 'jpeg', 'gif'}
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in allowed_extensions

def save_image(file, upload_folder):
    if file and allowed_file(file.filename):
        try:
            file_ext = file.filename.rsplit('.', 1)[1].lower()
            random_hex = secrets.token_hex(8)
            filename = f"{random_hex}_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.{file_ext}"
            filepath = os.path.join(upload_folder, filename)
            
            # Create directory if it doesn't exist
            os.makedirs(upload_folder, exist_ok=True)
            
            image = Image.open(file.stream)
            if image.mode in ('RGBA', 'P'):
                image = image.convert('RGB')
            
            image.thumbnail((1024, 1024))
            image.save(filepath, 'JPEG', quality=85)
            
            return filename
        except Exception as e:
            print(f"Error saving image: {str(e)}")
            return None
    return None

def analyze_strip_color(image_path):
    try:
        # Simple mock analysis - always return green for testing
        return 'green', 'Normal reading detected'
    except Exception as e:
        return 'pending', f'Analysis error: {str(e)}'