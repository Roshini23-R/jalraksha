import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { styles } from '../styles/styles';
import { dataAPI } from '../services/api';
import Loading from '../components/Loading';

const DataSubmissionScreen = ({ navigation }) => {
  const [formData, setFormData] = useState({
    area: '',
    strip_number: '',
    notes: ''
  });
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const requestCameraPermission = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Camera permission is needed to take photos.');
      return false;
    }
    return true;
  };

  const requestMediaPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Media library permission is needed to select photos.');
      return false;
    }
    return true;
  };

  const pickImage = async () => {
    if (!(await requestMediaPermission())) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled) {
        setImage(result.assets[0]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
      console.error('Image picker error:', error);
    }
  };

  const takePhoto = async () => {
    if (!(await requestCameraPermission())) return;

    try {
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled) {
        setImage(result.assets[0]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo');
      console.error('Camera error:', error);
    }
  };

  const handleSubmit = async () => {
    if (!formData.area || !formData.strip_number) {
      Alert.alert('Error', 'Please enter area and strip number');
      return;
    }

    if (!image) {
      Alert.alert('Error', 'Please select or take a photo of the test strip');
      return;
    }

    setLoading(true);
    setUploading(true);

    try {
      const submissionFormData = new FormData();
      submissionFormData.append('area', formData.area);
      submissionFormData.append('strip_number', formData.strip_number);
      submissionFormData.append('notes', formData.notes);
      
      // Prepare image for upload
      const localUri = image.uri;
      const filename = localUri.split('/').pop();
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';
      
      submissionFormData.append('image', {
        uri: localUri,
        name: filename,
        type
      });

      const response = await dataAPI.submitData(submissionFormData);
      
      if (response.data.success) {
        Alert.alert('Success', `Data submitted successfully! Status: ${response.data.status}`, [
          {
            text: 'OK',
            onPress: () => {
              // Reset form
              setFormData({ area: '', strip_number: '', notes: '' });
              setImage(null);
              setUploading(false);
            }
          }
        ]);
      } else {
        Alert.alert('Error', response.data.message);
      }
    } catch (error) {
      console.error('Submission error:', error);
      Alert.alert(
        'Submission Failed', 
        error.response?.data?.message || 'Failed to submit data. Please check your connection and try again.'
      );
    }
    setLoading(false);
    setUploading(false);
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Logout', 
          style: 'destructive',
          onPress: () => {
            localStorage.removeItem('authToken');
            localStorage.removeItem('user');
            navigation.replace('Login');
          }
        }
      ]
    );
  };

  if (uploading) {
    return <Loading message="Uploading and analyzing test strip..." />;
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.card}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={styles.title}>🧪 Submit Test Data</Text>
          <TouchableOpacity 
            style={[styles.button, styles.buttonDanger, { paddingHorizontal: 15, paddingVertical: 8 }]}
            onPress={handleLogout}
          >
            <Text style={styles.buttonText}>Logout</Text>
          </TouchableOpacity>
        </View>
        
        <Text style={{ textAlign: 'center', color: '#666', marginBottom: 20 }}>
          Welcome, {user.username} ({user.role})
        </Text>
      </View>

      {/* Submission Form */}
      <View style={styles.card}>
        <Text style={styles.subtitle}>Test Information</Text>

        <Text style={styles.label}>Area *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter area (e.g., Area 1, Sector 2)"
          value={formData.area}
          onChangeText={(text) => setFormData({...formData, area: text})}
        />

        <Text style={styles.label}>Strip Number *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter strip number"
          value={formData.strip_number}
          onChangeText={(text) => setFormData({...formData, strip_number: text})}
        />

        <Text style={styles.label}>Notes (Optional)</Text>
        <TextInput
          style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
          placeholder="Additional notes or observations"
          value={formData.notes}
          onChangeText={(text) => setFormData({...formData, notes: text})}
          multiline
        />

        {/* Image Selection */}
        <Text style={[styles.label, { marginTop: 20 }]}>Test Strip Image *</Text>
        <Text style={{ fontSize: 12, color: '#666', marginBottom: 10 }}>
          Take a clear photo of the test strip for analysis
        </Text>
        
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 }}>
          <TouchableOpacity 
            style={[styles.button, styles.buttonSecondary, { flex: 1, marginRight: 5 }]}
            onPress={pickImage}
          >
            <Text style={styles.buttonText}>📁 Choose Photo</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.button, styles.buttonSecondary, { flex: 1, marginLeft: 5 }]}
            onPress={takePhoto}
          >
            <Text style={styles.buttonText}>📷 Take Photo</Text>
          </TouchableOpacity>
        </View>

        {/* Image Preview */}
        {image && (
          <View style={{ alignItems: 'center', marginVertical: 15 }}>
            <Text style={styles.label}>Image Preview:</Text>
            <Image 
              source={{ uri: image.uri }} 
              style={styles.imagePreview}
              resizeMode="contain"
            />
            <TouchableOpacity 
              style={[styles.button, styles.buttonDanger]}
              onPress={() => setImage(null)}
            >
              <Text style={styles.buttonText}>🗑️ Remove Image</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Submit Button */}
        <TouchableOpacity 
          style={[
            styles.button, 
            styles.buttonSuccess, 
            loading && { opacity: 0.7 },
            (!formData.area || !formData.strip_number || !image) && { opacity: 0.5 }
          ]}
          onPress={handleSubmit}
          disabled={loading || !formData.area || !formData.strip_number || !image}
        >
          <Text style={styles.buttonText}>
            {loading ? '⏳ Submitting...' : '✅ Submit Data'}
          </Text>
        </TouchableOpacity>

        {/* Instructions */}
        <View style={{ marginTop: 20, padding: 15, backgroundColor: '#e3f2fd', borderRadius: 8 }}>
          <Text style={{ fontWeight: 'bold', marginBottom: 5, color: '#1565c0' }}>
            💡 Instructions:
          </Text>
          <Text style={{ fontSize: 12, color: '#1565c0', lineHeight: 16 }}>
            1. Fill in area and strip number{'\n'}
            2. Take a clear photo of the test strip{'\n'}
            3. Add any additional notes if needed{'\n'}
            4. Submit for automatic analysis{'\n'}
            5. Results will show as Green ✅ or Red 🚨
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

export default DataSubmissionScreen;