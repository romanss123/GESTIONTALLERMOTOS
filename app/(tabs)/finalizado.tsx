import DateTimePicker from '@react-native-community/datetimepicker';
import * as Print from 'expo-print';
import { useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { db } from './../lib/firebase';

export default function Finalizados() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [fecha, setFecha] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let q = query(collection(db, 'tickets'), where('estado', '==', 'finalizado'));
    if (fecha) {
      // Rango del día (00:00 a 23:59:59)
      const desde = new Date(fecha); desde.setHours(0,0,0,0);
      const hasta = new Date(fecha); hasta.setHours(23,59,59,999);
      q = query(
        collection(db, 'tickets'),
        where('estado', '==', 'finalizado'),
        where('finalizadoEl', '>=', desde),
        where('finalizadoEl', '<=', hasta)
      );
    }
    const unsub = onSnapshot(q, (snap) => {
      const items: any[] = [];
      snap.forEach(doc => items.push({ id: doc.id, ...doc.data() }));
      setTickets(items);
    });
    return () => unsub();
  }, [fecha]);

  // Función para imprimir el comprobante
  const imprimirTicket = async (ticket: any) => {
    const numeroTicket = ticket.numeroTicket || ticket.id.slice(-6);
    const html = `
      <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 380px; margin: 0 auto; background: #fff; border: 2px solid #c00; border-radius: 10px;">
        <h1 style="text-align: center; color: #c00; font-size: 28px;">COMPROBANTE FINAL</h1>
        <h2 style="text-align: center; font-size: 36px; color: #000; font-weight: bold;">${numeroTicket}</h2>
        <hr>
        <p style="font-size: 16px"><strong>Propietario:</strong> ${ticket.propietario} </p>
        <p style="font-size: 16px"><strong>Motor Nro.:</strong> ${ticket.motor}</p>
        <p style="font-size: 16px"><strong>Marca:</strong> ${ticket.marca}</p>
        <p style="font-size: 16px"><strong>Modelo:</strong> ${ticket.modelo}</p>
        <p style="font-size: 16px"><strong>Color:</strong> ${ticket.color}</p>
        <p style="font-size: 16px;"><strong>Teléfono:</strong> ${ticket.telefono}</p>
        <hr>
        <h3 style="color:#c00; font-size: 18px;">Trabajos realizados</h3>
        <ul style="list-style:none; padding:0;">
          ${ticket.trabajos?.map((t: any) => t.descripcion && `<li>${t.descripcion} - Gs. ${Number(t.monto).toLocaleString('es-ES')}</li>`).join('')}
        </ul>
        <h2 style="background:#c00;color:white;padding:12px;border-radius:8px;text-align:center;">TOTAL A PAGAR: Gs.${(ticket.totalFinal || 0).toLocaleString('es-ES')}</h2>
        <p style="text-align:center; font-size:12px;color:#888;margin-top:20px;">
          Fecha: ${ticket.finalizadoEl?.toDate?.().toLocaleDateString?.('es-PY')}
        </p>
      </div>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { dialogTitle: `Comprobante ${numeroTicket}` });
    } catch {
      alert('Error al imprimir el ticket');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Tickets Finalizados</Text>
      {/* Filtro por fecha */}
      <View style={{ marginBottom: 18, alignItems: 'center' }}>
        <TouchableOpacity
          onPress={() => setShowPicker(true)}
          style={{ backgroundColor: '#eee', padding: 10, borderRadius: 8 }}
        >
          <Text style={{ fontWeight: 'bold', color: '#c00' }}>
            {fecha ? `Filtrar: ${fecha.toLocaleDateString('es-PY')}` : 'Elegir fecha'}
          </Text>
        </TouchableOpacity>
        {showPicker && (
          <DateTimePicker
            value={fecha || new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            onChange={(evt, date) => {
              setShowPicker(false);
              if (date) setFecha(date);
            }}
          />
        )}
        {fecha && (
          <TouchableOpacity onPress={() => setFecha(null)} style={{ marginTop: 8 }}>
            <Text style={{ color: '#888' }}>Quitar filtro</Text>
          </TouchableOpacity>
        )}
      </View>
      {tickets.length === 0 && (
        <Text style={{ marginTop: 40, color: '#888', textAlign: 'center' }}>No hay tickets finalizados.</Text>
      )}
      {tickets.map(ticket => (
        <View key={ticket.id} style={styles.card}>
          <Text style={styles.numero}>#{ticket.numeroTicket}</Text>
          <Text style={styles.propietario}>{ticket.propietario || 'Sin nombre'}</Text>
          <Text style={styles.modelo}>Modelo: {ticket.modelo}</Text>
          <Text style={styles.total}>Total: Gs. {(ticket.totalFinal || 0).toLocaleString('es-ES')}</Text>
          <Text style={styles.fecha}>
            Finalizado el: {ticket.finalizadoEl?.toDate?.().toLocaleDateString?.('es-PY') || '-'}
          </Text>
          <TouchableOpacity
            style={{
              marginTop: 10,
              backgroundColor: '#c00',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 8,
              alignSelf: 'flex-end'
            }}
            onPress={() => imprimirTicket(ticket)}
          >
            <Text style={{ color: '#fff', fontWeight: 'bold' }}>Imprimir</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 20 },
  title: { fontSize: 26, fontWeight: 'bold', marginBottom: 16, color: '#c00', textAlign: 'center' },
  card: { backgroundColor: '#f5f5f5', borderRadius: 10, padding: 16, marginBottom: 12, elevation: 2 },
  numero: { fontSize: 24, fontWeight: 'bold', color: '#c00' },
  propietario: { fontSize: 18, marginVertical: 3 },
  modelo: { fontSize: 14, color: '#666', marginVertical: 2 },
  total: { fontSize: 16, fontWeight: 'bold', marginTop: 6 },
  fecha: { fontSize: 13, color: '#888', marginTop: 2 },
});

