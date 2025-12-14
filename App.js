import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Modal
} from 'react-native';

export default function App() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [showSignup, setShowSignup] = useState(false);
  const [showDataEntry, setShowDataEntry] = useState(false);
  const [waterData, setWaterData] = useState([]);
  
  const [newReading, setNewReading] = useState({
    location: '',
    ph: '',
    turbidity: '',
    chlorine: '',
    temperature: '',
    tds: '',
    conductivity: ''
  });

  // Sample user database
  const [users, setUsers] = useState([
    { username: 'dho1', password: 'dho123', role: 'dho', name: 'District Health Officer' },
    { username: 'municipal1', password: 'password123', role: 'municipal', name: 'Municipal Officer' },
    { username: 'asha1', password: 'asha123', role: 'asha', name: 'ASHA Worker 1' },
    { username: 'asha2', password: 'asha123', role: 'asha', name: 'ASHA Worker 2' }
  ]);

  // Sample initial water data
  const initialWaterData = [
    {
      id: 1,
      location: "Zone A - Residential Area",
      ph: 7.2,
      turbidity: 2.1,
      chlorine: 0.5,
      temperature: 25.0,
      tds: 120,
      conductivity: 200,
      timestamp: "2024-01-15 10:30:00",
      status: "Safe",
      color: "#28a745",
      added_by: "asha1"
    },
    {
      id: 2,
      location: "Zone B - Industrial Area", 
      ph: 6.8,
      turbidity: 5.3,
      chlorine: 0.2,
      temperature: 26.5,
      tds: 350,
      conductivity: 450,
      timestamp: "2024-01-15 11:15:00",
      status: "Warning",
      color: "#ffc107",
      added_by: "asha2"
    }
  ];

  // Initialize water data
  React.useEffect(() => {
    setWaterData(initialWaterData);
  }, []);

  const handleLogin = () => {
    if (!username || !password) {
      Alert.alert('Error', 'Please enter username and password');
      return;
    }

    setLoading(true);
    
    setTimeout(() => {
      setLoading(false);
      
      const user = users.find(u => u.username === username && u.password === password);
      
      if (user) {
        setLoggedIn(true);
        setCurrentUser(user);
      } else {
        Alert.alert('Login Failed', 'Invalid username or password. Try:\n\n👤 dho1 / dho123\n🏢 municipal1 / password123\n👩‍⚕️ asha1 / asha123');
      }
    }, 1000);
  };

  const handleSignup = () => {
    if (!signupData.fullName || !signupData.username || !signupData.password || !signupData.confirmPassword) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    if (signupData.password !== signupData.confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (users.find(u => u.username === signupData.username)) {
      Alert.alert('Error', 'Username already exists');
      return;
    }

    const newUser = {
      username: signupData.username,
      password: signupData.password,
      role: signupData.role,
      name: signupData.fullName
    };

    setUsers([...users, newUser]);
    setShowSignup(false);
    Alert.alert('Success', 'Account created successfully! You can now login.');
    
    setSignupData({
      fullName: '',
      username: '',
      password: '',
      confirmPassword: '',
      role: 'asha'
    });
  };

  // Water Quality Analysis Function
  const analyzeWaterQuality = (ph, turbidity, chlorine, temperature, tds) => {
    let status = "Safe";
    let color = "#28a745";
    let messages = [];

    // pH analysis
    if (ph < 6.5 || ph > 8.5) {
      if (ph < 6.0 || ph > 9.0) {
        status = "Critical";
        color = "#dc3545";
      } else {
        status = "Warning";
        color = "#ffc107";
      }
      messages.push(`pH level ${ph} is outside safe range (6.5-8.5)`);
    }

    // Turbidity analysis
    if (turbidity > 5) {
      if (turbidity > 10) {
        status = "Critical";
        color = "#dc3545";
      } else if (status !== "Critical") {
        status = "Warning";
        color = "#ffc107";
      }
      messages.push(`Turbidity ${turbidity} NTU exceeds safe limit (5 NTU)`);
    }

    // Chlorine analysis
    if (chlorine < 0.2 || chlorine > 4) {
      if (chlorine === 0 || chlorine > 5) {
        status = "Critical";
        color = "#dc3545";
      } else if (status !== "Critical") {
        status = "Warning";
        color = "#ffc107";
      }
      messages.push(`Chlorine level ${chlorine} mg/L outside safe range (0.2-4 mg/L)`);
    }

    // Temperature analysis
    if (temperature > 30) {
      if (status !== "Critical" && status !== "Warning") {
        status = "Warning";
        color = "#ffc107";
      }
      messages.push(`Temperature ${temperature}°C is high`);
    }

    // TDS analysis
    if (tds && tds > 500) {
      if (tds > 1000 && status !== "Critical") {
        status = "Critical";
        color = "#dc3545";
      } else if (status !== "Critical" && status !== "Warning") {
        status = "Warning";
        color = "#ffc107";
      }
      messages.push(`TDS level ${tds} mg/L exceeds limit (500 mg/L)`);
    }

    if (messages.length === 0) {
      messages.push("All parameters within safe limits");
    }

    return { status, color, messages };
  };

  const handleSubmitReading = () => {
    // Validate required fields
    if (!newReading.location || !newReading.ph || !newReading.turbidity || !newReading.chlorine || !newReading.temperature) {
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }

    // Convert string values to numbers
    const readingData = {
      location: newReading.location,
      ph: parseFloat(newReading.ph),
      turbidity: parseFloat(newReading.turbidity),
      chlorine: parseFloat(newReading.chlorine),
      temperature: parseFloat(newReading.temperature),
      tds: newReading.tds ? parseFloat(newReading.tds) : 0,
      conductivity: newReading.conductivity ? parseFloat(newReading.conductivity) : 0
    };

    // Analyze water quality
    const analysis = analyzeWaterQuality(
      readingData.ph,
      readingData.turbidity,
      readingData.chlorine,
      readingData.temperature,
      readingData.tds
    );

    // Create new reading object
    const newWaterReading = {
      id: waterData.length + 1,
      ...readingData,
      timestamp: new Date().toLocaleString(),
      status: analysis.status,
      color: analysis.color,
      added_by: currentUser.username
    };

    // Add to water data
    setWaterData([...waterData, newWaterReading]);
    
    // Show success message with analysis
    Alert.alert(
      'Success!', 
      `Water quality data submitted successfully!\n\nStatus: ${analysis.status}\n\n${analysis.messages.join('\n')}`,
      [{ text: 'OK' }]
    );

    // Reset form and close modal
    setNewReading({
      location: '',
      ph: '',
      turbidity: '',
      chlorine: '',
      temperature: '',
      tds: '',
      conductivity: ''
    });
    setShowDataEntry(false);
  };

  const handleLogout = () => {
    setLoggedIn(false);
    setCurrentUser(null);
    setUsername('');
    setPassword('');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Safe': return '#28a745';
      case 'Warning': return '#ffc107';
      case 'Critical': return '#dc3545';
      default: return '#6c757d';
    }
  };

  if (loggedIn) {
    return (
      <View style={styles.dashboardContainer}>
        <Text style={styles.title}>💧 JalRakshak</Text>
        <Text style={styles.subtitle}>Water Quality Monitoring System</Text>
        
        <View style={styles.dashboardCard}>
          <Text style={styles.welcome}>Welcome, {currentUser ? currentUser.name : 'User'}!</Text>
          <Text style={styles.role}>Role: {currentUser ? currentUser.role.toUpperCase() : 'USER'}</Text>
          
          {/* ASHA Worker Specific Actions */}
          {currentUser && currentUser.role === 'asha' && (
            <View style={styles.ashaActions}>
              <Text style={styles.sectionTitle}>ASHA Worker Tasks</Text>
              <TouchableOpacity 
                style={styles.primaryButton}
                onPress={() => setShowDataEntry(true)}
              >
                <Text style={styles.buttonText}>➕ Add New Water Reading</Text>
              </TouchableOpacity>
              
              <View style={styles.taskList}>
                <Text style={styles.taskItem}>✅ Conduct house visits</Text>
                <Text style={styles.taskItem}>✅ Collect water samples</Text>
                <Text style={styles.taskItem}>✅ Test water quality</Text>
                <Text style={styles.taskItem}>✅ Report issues</Text>
              </View>
            </View>
          )}

          <View style={styles.waterQuality}>
            <Text style={styles.sectionTitle}>Recent Water Quality Readings</Text>
            {waterData.map((item) => (
              <View key={item.id} style={[styles.qualityItem, { borderLeftColor: getStatusColor(item.status) }]}>
                <View style={styles.qualityHeader}>
                  <Text style={styles.location}>{item.location}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                    <Text style={styles.statusText}>{item.status}</Text>
                  </View>
                </View>
                <View style={styles.qualityDetails}>
                  <Text style={styles.detail}>pH: {item.ph} | Turbidity: {item.turbidity} NTU</Text>
                  <Text style={styles.detail}>Chlorine: {item.chlorine} mg/L | Temp: {item.temperature}°C</Text>
                  <Text style={styles.timestamp}>Added by: {item.added_by} | {item.timestamp}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <TouchableOpacity 
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.buttonText}>Logout</Text>
        </TouchableOpacity>

        {/* Data Entry Modal for ASHA Workers */}
        <Modal
          visible={showDataEntry}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowDataEntry(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Enter Water Quality Data</Text>
              
              <ScrollView style={styles.formScroll}>
                <TextInput
                  style={styles.input}
                  placeholder="Location (e.g., Zone A, Village Name)"
                  placeholderTextColor="#999"
                  value={newReading.location}
                  onChangeText={(text) => setNewReading({...newReading, location: text})}
                />
                
                <TextInput
                  style={styles.input}
                  placeholder="pH Level (6.5-8.5 is safe)"
                  placeholderTextColor="#999"
                  value={newReading.ph}
                  onChangeText={(text) => setNewReading({...newReading, ph: text})}
                  keyboardType="numeric"
                />
                
                <TextInput
                  style={styles.input}
                  placeholder="Turbidity in NTU (≤5 is safe)"
                  placeholderTextColor="#999"
                  value={newReading.turbidity}
                  onChangeText={(text) => setNewReading({...newReading, turbidity: text})}
                  keyboardType="numeric"
                />
                
                <TextInput
                  style={styles.input}
                  placeholder="Chlorine in mg/L (0.2-4 is safe)"
                  placeholderTextColor="#999"
                  value={newReading.chlorine}
                  onChangeText={(text) => setNewReading({...newReading, chlorine: text})}
                  keyboardType="numeric"
                />
                
                <TextInput
                  style={styles.input}
                  placeholder="Temperature in °C (≤30 is safe)"
                  placeholderTextColor="#999"
                  value={newReading.temperature}
                  onChangeText={(text) => setNewReading({...newReading, temperature: text})}
                  keyboardType="numeric"
                />
                
                <TextInput
                  style={styles.input}
                  placeholder="TDS in mg/L (Optional)"
                  placeholderTextColor="#999"
                  value={newReading.tds}
                  onChangeText={(text) => setNewReading({...newReading, tds: text})}
                  keyboardType="numeric"
                />
                
                <TextInput
                  style={styles.input}
                  placeholder="Conductivity (Optional)"
                  placeholderTextColor="#999"
                  value={newReading.conductivity}
                  onChangeText={(text) => setNewReading({...newReading, conductivity: text})}
                  keyboardType="numeric"
                />
              </ScrollView>

              <View style={styles.modalButtons}>
                <TouchableOpacity 
                  style={[styles.button, styles.cancelButton]}
                  onPress={() => setShowDataEntry(false)}
                >
                  <Text style={styles.buttonText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[styles.button, styles.submitButton]}
                  onPress={handleSubmitReading}
                >
                  <Text style={styles.buttonText}>Submit Reading</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>💧 JalRakshak</Text>
          <Text style={styles.subtitle}>Water Quality Monitoring System</Text>
        </View>

        <View style={styles.formContainer}>
          <TextInput
            style={styles.input}
            placeholder="Username"
            placeholderTextColor="#999"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
          />
          
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#999"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />

          <TouchableOpacity 
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Login</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.signupButton}
            onPress={() => setShowSignup(true)}
          >
            <Text style={styles.signupButtonText}>Don't have an account? Sign Up</Text>
          </TouchableOpacity>

          <View style={styles.testAccounts}>
            <Text style={styles.testTitle}>Test Accounts:</Text>
            <Text style={styles.testAccount}>👤 dho1 / dho123 (DHO)</Text>
            <Text style={styles.testAccount}>🏢 municipal1 / password123 (Municipal)</Text>
            <Text style={styles.testAccount}>👩‍⚕️ asha1 / asha123 (ASHA Worker)</Text>
            <Text style={styles.testAccount}>👩‍⚕️ asha2 / asha123 (ASHA Worker)</Text>
          </View>
        </View>
      </ScrollView>

      {/* Signup Modal */}
      <Modal
        visible={showSignup}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSignup(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Create New Account</Text>
            
            <TextInput
              style={styles.input}
              placeholder="Full Name"
              placeholderTextColor="#999"
              value={signupData.fullName}
              onChangeText={(text) => setSignupData({...signupData, fullName: text})}
            />
            
            <TextInput
              style={styles.input}
              placeholder="Username"
              placeholderTextColor="#999"
              value={signupData.username}
              onChangeText={(text) => setSignupData({...signupData, username: text})}
              autoCapitalize="none"
            />
            
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#999"
              value={signupData.password}
              onChangeText={(text) => setSignupData({...signupData, password: text})}
              secureTextEntry
            />
            
            <TextInput
              style={styles.input}
              placeholder="Confirm Password"
              placeholderTextColor="#999"
              value={signupData.confirmPassword}
              onChangeText={(text) => setSignupData({...signupData, confirmPassword: text})}
              secureTextEntry
            />

            <View style={styles.roleContainer}>
              <Text style={styles.roleLabel}>Role:</Text>
              <View style={styles.roleOptions}>
                <TouchableOpacity 
                  style={[styles.roleButton, signupData.role === 'asha' && styles.roleButtonSelected]}
                  onPress={() => setSignupData({...signupData, role: 'asha'})}
                >
                  <Text style={[styles.roleButtonText, signupData.role === 'asha' && styles.roleButtonTextSelected]}>ASHA Worker</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.roleButton, signupData.role === 'municipal' && styles.roleButtonSelected]}
                  onPress={() => setSignupData({...signupData, role: 'municipal'})}
                >
                  <Text style={[styles.roleButtonText, signupData.role === 'municipal' && styles.roleButtonTextSelected]}>Municipal</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.roleButton, signupData.role === 'dho' && styles.roleButtonSelected]}
                  onPress={() => setSignupData({...signupData, role: 'dho'})}
                >
                  <Text style={[styles.roleButtonText, signupData.role === 'dho' && styles.roleButtonTextSelected]}>DHO</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.button, styles.cancelButton]}
                onPress={() => setShowSignup(false)}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.button, styles.signupConfirmButton]}
                onPress={handleSignup}
              >
                <Text style={styles.buttonText}>Create Account</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#2196F3',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    textAlign: 'center',
    color: '#666',
    marginBottom: 20,
  },
  formContainer: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 16,
    marginBottom: 16,
    borderRadius: 8,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  button: {
    backgroundColor: '#2196F3',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  signupButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2196F3',
    marginBottom: 20,
  },
  signupButtonText: {
    color: '#2196F3',
    fontSize: 16,
  },
  testAccounts: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#e9ecef',
    borderRadius: 8,
  },
  testTitle: {
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#495057',
    fontSize: 16,
    textAlign: 'center',
  },
  testAccount: {
    color: '#6c757d',
    marginBottom: 4,
    fontSize: 14,
  },
  dashboardContainer: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 20,
  },
  dashboardCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  welcome: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  role: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  ashaActions: {
    marginBottom: 20,
    padding: 16,
    backgroundColor: '#e7f3ff',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  primaryButton: {
    backgroundColor: '#28a745',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  taskList: {
    marginTop: 10,
  },
  taskItem: {
    padding: 8,
    fontSize: 14,
    color: '#333',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  waterQuality: {
    marginTop: 10,
  },
  qualityItem: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  qualityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  location: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  qualityDetails: {
    marginTop: 4,
  },
  detail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  timestamp: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
    fontStyle: 'italic',
  },
  logoutButton: {
    backgroundColor: '#dc3545',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 12,
    width: '100%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2196F3',
    marginBottom: 20,
    textAlign: 'center',
  },
  formScroll: {
    maxHeight: 400,
  },
  roleContainer: {
    marginBottom: 20,
  },
  roleLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  roleOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  roleButton: {
    flex: 1,
    padding: 12,
    marginHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  roleButtonSelected: {
    backgroundColor: '#2196F3',
    borderColor: '#2196F3',
  },
  roleButtonText: {
    color: '#666',
    fontSize: 14,
  },
  roleButtonTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    marginRight: 8,
    backgroundColor: '#6c757d',
  },
  signupConfirmButton: {
    flex: 1,
    marginLeft: 8,
    backgroundColor: '#28a745',
  },
  submitButton: {
    flex: 1,
    marginLeft: 8,
    backgroundColor: '#2196F3',
  },
});