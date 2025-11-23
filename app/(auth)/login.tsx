// app/(auth)/login.tsx
import { useRouter } from 'expo-router';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from './../lib/auth';
import { auth, db } from './../lib/firebase';

export default function Login() {
  const [email, setEmail] = useState('romanrosaly02@gmail.com'); // ← cambialo por tu usuario real
  const [password, setPassword] = useState('Mroman.123');
  const { login } = useAuth();
  const router = useRouter();

  const handleLogin = async () => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // GUARDAR ROL EN CUSTOM CLAIMS (o en Firestore)
      await setDoc(doc(db, 'users', user.uid), {
        email: user.email,
        rol: 'admin', // ← cambialo a 'empleado' si querés otro usuario
      }, { merge: true });

      Alert.alert('Éxito', 'Sesión iniciada');
      router.replace('/(tabs)');
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>GESTIÓN TALLER</Text>
      <TextInput style={styles.input} placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <TextInput style={styles.input} placeholder="Contraseña" value={password} onChangeText={setPassword} secureTextEntry />
      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>INGRESAR</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', justifyContent: 'center', padding: 30 },
  title: { fontSize: 32, fontWeight: 'bold', color: '#c00', textAlign: 'center', marginBottom: 50 },
  input: { backgroundColor: '#f5f5f5', padding: 15, borderRadius: 8, marginBottom: 15 },
  button: { backgroundColor: '#c00', padding: 18, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});