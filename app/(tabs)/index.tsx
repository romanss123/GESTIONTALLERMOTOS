// app/(tabs)/index.tsx
import { Link } from 'expo-router';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from './../lib/auth';
import { db } from './../lib/firebase';

export default function TicketsActivos() {
  const [tickets, setTickets] = useState<any[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    const q = query(collection(db, 'tickets'), where('estado', '==', 'activo'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTickets(data);
    });
    return unsubscribe;
  }, []);

  return (
    <View style={styles.container}>
      <FlatList
      data={tickets}
      keyExtractor={item => item.id}
      renderItem={({ item }) => (
        <Link href={`/(tabs)/ticket/${item.id}`} asChild>
          <TouchableOpacity style={styles.card}>
            <Text style={styles.ticketId}>#{item.numeroTicket || item.id.slice(-6)}</Text>
            <Text style={styles.cliente}>{item.cliente || item.propietario}</Text>
            <Text style={styles.modelo}>{item.modelo || item.placa}</Text>
            <Text style={styles.monto}>Gs. {(item.totalTrabajos || 0).toLocaleString('es-ES')}</Text>
          </TouchableOpacity>
        </Link>
      )}
      ListEmptyComponent={<Text style={{ textAlign: 'center', marginTop: 50, color: '#666' }}>No hay tickets activos</Text>}
    />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  card: { backgroundColor: '#f9f9f9', margin: 10, padding: 15, borderRadius: 10, borderLeftWidth: 5, borderLeftColor: '#c00' },
  ticketId: { fontSize: 18, fontWeight: 'bold', color: '#c00' },
  cliente: { fontSize: 16, fontWeight: '600' },
  modelo: { color: '#c00', fontWeight: 'bold' },
  monto: { marginTop: 5, fontSize: 16, color: '#000' },
});