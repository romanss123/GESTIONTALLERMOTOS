import * as Linking from 'expo-linking';
import * as Print from 'expo-print';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAuth } from './../../lib/auth';
import { db } from './../../lib/firebase';

export default function TicketDetalle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();

  const [ticket, setTicket] = useState<any>(null);
  const [productos, setProductos] = useState<{ descripcion: string; monto: string }[]>([{ descripcion: '', monto: '' }]);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'tickets', id), (doc) => {
      if (doc.exists()) setTicket({ id: doc.id, ...doc.data() });
    });
    return unsub;
  }, [id]);

  if (!ticket) return <Text style={{ textAlign: 'center', marginTop: 50 }}>Cargando...</Text>;

  const totalProductos = productos.reduce((s, p) => s + Number(p.monto || 0), 0);
  const totalFinal = (ticket.totalTrabajos || 0) + totalProductos;

const finalizarAsync = async () => {
  try {
    await updateDoc(doc(db, 'tickets', id), {
      estado: 'finalizado',
      productos: productos.filter(p => p.descripcion && p.monto),
      totalProductos,
      totalFinal,
      finalizadoPor: user?.email,
      finalizadoEl: serverTimestamp(),
    });

    try {
      const telefonoLimpio = (ticket.telefono || '').replace(/\D/g, '');
      const telefonoFinal = telefonoLimpio.startsWith('595')
        ? telefonoLimpio
        : '595' + telefonoLimpio.replace(/^0/, '');
      const numeroTicket = ticket.numeroTicket || id.slice(-6);
      const mensaje = encodeURIComponent(
        `¡Hola *${ticket.propietario}*!\n\nTu vehículo con ticket *${numeroTicket}* ya está listo.\nMotor: *${ticket.motor}*\nTotal a pagar: *Gs. ${totalFinal.toLocaleString('es-ES')}*\n\nPodés pasar a retirarlo cuando quieras.\n¡Gracias por confiar en nosotros!`
      );
      const url = `https://wa.me/${telefonoFinal}?text=${mensaje}`;
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        Alert.alert('WhatsApp no disponible', 'Se guardó el ticket pero no se pudo abrir WhatsApp');
      }
    } catch (waError) {
      Alert.alert('Error WhatsApp', 'Se guardó el ticket pero no se envió el mensaje');
    }

    Alert.alert('¡Listo!', 'Ticket finalizado correctamente');
    router.back();

  } catch (error: any) {
    Alert.alert('Error', 'No se pudo finalizar el ticket: ' + error.message);
  }
};

const finalizar = () => {
  console.log('ID:', id);
  console.log('Usuario:', user?.email);
  console.log('Ticket:', ticket);
  console.log('Datos formulario:', ticket);

  Alert.alert(
    'Finalizar ticket',
    '¿El cliente ya pagó?',
    [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'SÍ, FINALIZAR',
        // SOLO función normal, NO async
        onPress: finalizarAsync
      },
    ],
    { cancelable: true }
  );
};

  // ========== Imprimir comprobante final importante ==========
  const imprimirFinal = async () => {
    const numeroTicket = ticket.numeroTicket || id.slice(-6);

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
        ${productos && productos.length > 0 ? `
          <h3 style="color:#c00; font-size:18px;">Productos utilizados</h3>
          <ul style="list-style:none; padding:0;">
            ${productos.filter(p => p.descripcion && p.monto).map(p => `<li>${p.descripcion} - Gs. ${Number(p.monto).toLocaleString('es-ES')}</li>`).join('')}
          </ul>
        ` : ''}
        <h2 style="background:#c00;color:white;padding:12px;border-radius:8px;text-align:center;">TOTAL A PAGAR: Gs.${totalFinal.toLocaleString()}</h2>
        ${ticket.signature ? `<img src="data:image/png;base64,${ticket.signature}" style="max-width: 250px; display: block; margin: 20px auto; border: 1px solid #000;"/>` : ''}
        <p style="text-align:center; font-size:12px;color:#888;margin-top:20px;">
          Finalizado por: ${user?.email}<br>
          Fecha: ${new Date().toLocaleDateString('es-PY')} - Hora: ${new Date().toLocaleTimeString('es-PY', {hour: '2-digit', minute: '2-digit'})}
        </p>
      </div>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { dialogTitle: `Comprobante ${numeroTicket}` });
    } catch (error) {
      Alert.alert('Error', 'No se pudo imprimir');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Ticket #{ticket.numeroTicket || id.slice(-6)}</Text>
      <Text style={styles.cliente}>{ticket.propietario} - {ticket.modelo}</Text>

      {ticket.estado === 'finalizado' ? (
        <View style={styles.finalizado}>
          <Text style={styles.finalizadoText}>FINALIZADO</Text>
          <Text style={{ fontSize: 18, marginTop: 10 }}>Total cobrado: Gs.{ticket.totalFinal?.toLocaleString('es-ES')}</Text>
        </View>
      ) : (
        <>
          <Text style={styles.seccion}>Productos utilizados</Text>
          {productos.map((p, i) => (
            <View key={i} style={{ flexDirection: 'row', marginBottom: 10 }}>
              <TextInput
                style={[styles.input, { flex: 2 }]}
                placeholder="Producto"
                value={p.descripcion}
                onChangeText={t => {
                  const newP = [...productos];
                  newP[i].descripcion = t;
                  setProductos(newP);
                }}
              />
              <TextInput
                style={[styles.input, { flex: 1, marginLeft: 10 }]}
                placeholder="Gs."
                keyboardType="numeric"
                value={p.monto}
                onChangeText={t => {
                  const newP = [...productos];
                  newP[i].monto = t;
                  setProductos(newP);
                }}
              />
            </View>
          ))}
          <TouchableOpacity style={styles.addButton} onPress={() => setProductos([...productos, { descripcion: '', monto: '' }])}>
            <Text style={styles.addText}>+ Agregar producto</Text>
          </TouchableOpacity>

          <View style={styles.totales}>
            <Text>Mano de obra: Gs.{(ticket.totalTrabajos || 0).toLocaleString('es-ES')}</Text>
            <Text>Productos: Gs.{totalProductos.toLocaleString('es-ES')}</Text>
            <Text style={styles.totalFinal}>TOTAL: Gs.{totalFinal.toLocaleString('es-ES')}</Text>
          </View>

          <TouchableOpacity style={styles.finalizarBtn} onPress={finalizar}>
            <Text style={styles.finalizarText}>FINALIZAR Y ENVIAR WHATSAPP</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.imprimirBtn} onPress={imprimirFinal}>
            <Text style={styles.imprimirText}>IMPRIMIR COMPROBANTE</Text>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 20 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#c00', textAlign: 'center' },
  cliente: { fontSize: 18, textAlign: 'center', marginVertical: 10 },
  seccion: { fontSize: 18, fontWeight: 'bold', marginVertical: 20, color: '#000' },
  input: { backgroundColor: '#f5f5f5', padding: 15, borderRadius: 8 },
  addButton: { backgroundColor: '#eee', padding: 12, borderRadius: 8, alignItems: 'center', marginVertical: 10 },
  addText: { color: '#c00', fontWeight: 'bold' },
  totales: { marginVertical: 20, padding: 15, backgroundColor: '#f9f9f9', borderRadius: 8 },
  totalFinal: { fontSize: 24, fontWeight: 'bold', color: '#c00', marginTop: 10 },
  finalizarBtn: { backgroundColor: '#c00', padding: 20, borderRadius: 10, alignItems: 'center', marginTop: 20 },
  finalizarText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  imprimirBtn: { backgroundColor: '#000', padding: 18, borderRadius: 10, alignItems: 'center', marginTop: 15 },
  imprimirText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  finalizado: { backgroundColor: '#e8f5e8', padding: 30, borderRadius: 15, alignItems: 'center', marginVertical: 50 },
  finalizadoText: { fontSize: 32, fontWeight: 'bold', color: '#c00' },
});
