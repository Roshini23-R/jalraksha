import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
  StyleSheet,
  ActivityIndicator
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { submitASHAData, getAreas } from '../services/api';
import { useAuth } from '../context/AuthContext';

const ASHADashboard = () => {
  const [formData, setFormData] = useState({
    area: '',
    stripNumber: '',
    image: null,
    notes: ''
  });
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    loadAreas();
  }, []);

  const loadAreas = async () => {
    try {
      setLoading(true);
      const response = await getAreas();
      setAreas(response.areas || []);
    } catch (error) {
      Alert.alert('Error', 'Failed to load areas');
    } finally {
      setLoading(false);
    }
  };

  const takePhoto = () => {
    launchCamera({
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 800,
      maxHeight: 800,
    }, (response) => {
      if (response.assets && response.assets[0]) {
        setFormData({...formData, image: response.assets[0]});
      }
    });
  };

  const selectPhoto = () => {
    launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 800,
      maxHeight: 800,
    }, (response) => {
      if (response.assets && response.assets[0]) {
        setFormData({...formData, image: response.assets[0]});
      }
    });
  };

  const handleSubmit = async () => {
    if (!formData.area || !formData.stripNumber || !formData.image) {
      Alert.alert('Error', 'Please fill all required fields and take a photo');
      return;
    }

    setSubmitting(true);
    try {
      const submissionData = new FormData();
      submissionData.append('area_id', formData.area);
      submissionData.append('strip_number', formData.stripNumber);
      submissionData.append('notes', formData.notes);
      submissionData.append('image', {
        uri: formData.image.uri,
        type: formData.image.type || 'image/jpeg',
        name: `strip_${Date.now()}.jpg`
      });

      const result = await submitASHAData(submissionData);
      
      if (result.success) {
        Alert.alert('Success', 'Data submitted successfully!');
        setFormData({
          area: '',
          stripNumber: '',
          image: null,
          notes: ''
        });
      } else {
        Alert.alert('Error', result.error || 'Submission failed');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to submit data. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Data Submission</Text>
      <Text style={styles.welcome}>Welcome, {user?.username}</Text>

      <View style={styles.form}>
        {/* Area Selection */}
        <View style={styles.field}>
          <Text style={styles.label}>Select Area *</Text>
          {loading ? (
            <ActivityIndicator />
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.areaButtons}>
                {areas.map((area) => (
                  <TouchableOpacity
                    key={area.id}
                    style={[
                      styles.areaButton,
                      formData.area === area.id && styles.areaButtonSelected
                    ]}
                    onPress={() => setFormData({...formData, area: area.id})}
                  >
                    <Text style={formData.area === area.id ? styles.areaTextSelected : styles.areaText}>
                      {area.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          )}
        </View>

        {/* Strip Number */}
        <View style={styles.field}>
          <Text style={styles.label}>Strip Number *</Text>
          <TextInput
            style={styles.input}
            value={formData.stripNumber}
            onChangeText={(text) => setFormData({...formData, stripNumber: text})}
            placeholder="Enter strip number"
          />
        </View>

        {/* Image Upload */}
        <View style={styles.field}>
          <Text style={styles.label}>Strip Image *</Text>
          {formData.image ? (
            <View style={styles.imagePreview}>
              <Image 
                source={{ uri: formData.image.uri }} 
                style={styles.image} 
              />
              <TouchableOpacity 
                style={styles.removeImage}
                onPress={() => setFormData({...formData, image: null})}
              >
                <Text style={styles.removeImageText}>Remove</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.imageButtons}>
              <TouchableOpacity style={styles.imageButton} onPress={takePhoto}>
                <Text style={styles.imageButtonText}>Take Photo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.imageButton} onPress={selectPhoto}>
                <Text style={styles.imageButtonText}>Choose from Gallery</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Notes */}
        <View style={styles.field}>
          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={formData.notes}
            onChangeText={(text) => setFormData({...formData, notes: text})}
            placeholder="Additional notes..."
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity 
          style={[
            styles.submitButton,
            (!formData.area || !formData.stripNumber || !formData.image) && styles.submitButtonDisabled
          ]}
          onPress={handleSubmit}
          disabled={submitting || !formData.area || !formData.stripNumber || !formData.image}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Submit Data</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1E88E5',
    marginTop: 40,
    marginBottom: 5,
  },
  welcome: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
  },
  form: {
    marginBottom: 30,
  },
  field: {
    marginBottom: 25,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 15,
    borderRadius: 8,
    fontSize: 16,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  areaButtons: {
    flexDirection: 'row',
  },
  areaButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    marginRight: 10,
  },
  areaButtonSelected: {
    backgroundColor: '#1E88E5',
  },
  areaText: {
    color: '#666',
  },
  areaTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
  },
  imageButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  imageButton: {
    flex: 1,
    padding: 15,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  imageButtonText: {
    color: '#333',
    fontWeight: '500',
  },
  imagePreview: {
    alignItems: 'center',
  },
  image: {
    width: 200,
    height: 200,
    borderRadius: 8,
    marginBottom: 10,
  },
  removeImage: {
    padding: 10,
  },
  removeImageText: {
    color: '#E53935',
    fontWeight: '500',
  },
  submitButton: {
    backgroundColor: '#1E88E5',
    padding: 18,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default ASHADashboard;