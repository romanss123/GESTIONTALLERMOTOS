import * as Linking from 'expo-linking';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { addDoc, collection, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import ScannerModal from '../../components/ScannerModal';
import SignaturePad from '../../components/SignaturePad';
import { useAuth } from '../lib/auth';
import { db } from '../lib/firebase';

const terminos = `
TODOS LOS PRESUPUESTOS CONFIRMADOS CON ENTREGA DEL 50%
Autorizo los trabajos detallados en esta orden y doy mi conformidad para el cambio de repuestos y otros materiales necesarios para efectuarlos.
Doy también mi conformidad para realizar pruebas, al momento de su retiro.
La Empresa es responsable únicamente de la moto y accesorios especificados en esta orden de trabajo.
Los repuestos usados si no son retirados por el propietario serán destruidos inmediatamente.
La moto será entregada únicamente al portador de esta orden o al propietario indicado en esta con su cédula de identidad.
La moto deberá ser retirada en un plazo no mayor de noventa (90) días de la fecha de entrega indicada, transcurrido dicho plazo se cobrará el importe de guaraníes cinco mil (Gs. 5.000) por día por derecho de almacenamiento hasta los sesenta (60) días de la fecha de entrega indicada, transcurrido ese tiempo la empresa no se hace responsable por la moto.
`;

export default function CrearTicket() {
  const { user } = useAuth();
  const [showScanner, setShowScanner] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);

  const [form, setForm] = useState({
    propietario: '',
    telefono: '',
    marca: '',
    modelo: '',
    motor: '',
    color: '',
    accesorios: '',
    observaciones: '',
    trabajos: [{ descripcion: '', monto: '' }],
  });

  const handleScan = (data: string) => {
    // Ajusta los campos según el formato de tu talonario/QR
    const partes = data.split('|');
    setForm(prev => ({
      ...prev,
      propietario: partes[0] || '',
      telefono: partes[1] || '',
      motor: partes[2] || '',
      // Si el QR incluye más campos, agrégalos aquí
    }));
  };

  const addTrabajo = () => {
    setForm(prev => ({
      ...prev,
      trabajos: [...prev.trabajos, { descripcion: '', monto: '' }]
    }));
  };

  const guardar = async () => {
    // Validación de campos principales
    if (!form.propietario || !form.telefono || !form.marca || !form.modelo || !form.motor) {
      Alert.alert('Error', 'Completá todos los campos principales');
      return;
    }
    // Validar trabajos
    const tieneTrabajo = form.trabajos.some(t => t.descripcion.trim().length > 0);
    if (!tieneTrabajo) {
      Alert.alert('Error', 'Agregá al menos un trabajo a realizar');
      return;
    }

    const total = form.trabajos.reduce((s, t) => s + Number(t.monto || 0), 0);

    try {
      // CONTADOR tipo talonario
      const counterRef = doc(db, 'config', 'ticketCounter');
      let numeroTicket = 1;
      const snap = await getDoc(counterRef);
      if (snap.exists()) numeroTicket = (snap.data()?.ultimoNumero || 0) + 1;
      await setDoc(counterRef, { ultimoNumero: numeroTicket }, { merge: true });
      const numeroFormateado = String(numeroTicket).padStart(5, '0');

      // GUARDAR ticket Firebase
      await addDoc(collection(db, 'tickets'), {
        ...form,
        totalTrabajos: total,
        signature,
        estado: 'activo',
        creadoPor: user?.email,
        creadoEl: serverTimestamp(),
        numeroTicket: numeroFormateado,
        numeroTicketInt: numeroTicket,
        fechaIngreso: new Date().toLocaleDateString('es-PY'),
        horaIngreso: new Date().toLocaleTimeString('es-PY', { hour: '2-digit', minute: '2-digit' }),
      });

      // WhatsApp
      if (form.telefono) {
        const tel = form.telefono.replace(/\D/g, '');
        const telFinal = tel.startsWith('595') ? tel : '595' + tel.replace(/^0/, '');
        const msg = encodeURIComponent(
          `¡Hola *${form.propietario}*!\n\nTu orden *#${numeroFormateado}* fue ingresada.\nMotor: *${form.motor}*\nTe avisamos cuando esté listo.\n¡Gracias!`
        );
        await Linking.openURL(`https://wa.me/${telFinal}?text=${msg}`);
      }

      await imprimirTalonario(numeroFormateado, total);

      Alert.alert('¡Listo!', `Orden #${numeroFormateado} creada`);
      setForm({
        propietario: '',
        telefono: '',
        marca: '',
        modelo: '',
        motor: '',
        color: '',
        accesorios: '',
        observaciones: '',
        trabajos: [{ descripcion: '', monto: '' }],
      });
      setSignature(null);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const imprimirTalonario = async (numero: string, total: number) => {
    const html = `
      <div style="font-family: Arial; font-size: 14px; max-width: 380px; margin: 0 auto;">
        <h1 style="text-align: center; color: #c00; font-size: 36px;">ORDEN DE TRABAJO</h1>
        <h2 style="text-align: center; font-size: 48px; font-weight: bold;">Nº ${numero}</h2>
        <p style="text-align: right;">Fecha: ${new Date().toLocaleDateString('es-PY')} - ${new Date().toLocaleTimeString('es-PY', { hour: '2-digit', minute: '2-digit' })}</p>
        <hr style="border: 2px solid #c00;">
        <table width="100%">
          <tr><td><strong>Propietario:</strong> ${form.propietario}</td><td><strong>Teléfono:</strong> ${form.telefono}</td></tr>
          <tr><td><strong>Marca:</strong> ${form.marca}</td><td><strong>Modelo:</strong> ${form.modelo}</td></tr>
          <tr><td><strong>Motor Nro.:</strong> ${form.motor}</td><td><strong>Color:</strong> ${form.color}</td></tr>
        </table>
        <p><strong>Accesorios:</strong> ${form.accesorios || 'Ninguno'}</p>
        <p><strong>Observaciones:</strong> ${form.observaciones || 'Ninguna'}</p>
        <h3 style="color: #c00;">Trabajos a realizar:</h3>
        <ul>
          ${form.trabajos.filter(t => t.descripcion).map(t => `<li>${t.descripcion} - Gs. ${Number(t.monto).toLocaleString('es-ES')}</li>`).join('')}
        </ul>
        <h2 style="color: #c00;">TOTAL: Gs. ${total.toLocaleString('es-ES')}</h2>
        ${signature ? `<img src="data:image/png;base64,${signature}" style="max-width:280px; margin-top:20px; border:2px solid #000;"/>` : ''}
        <p style="margin-top: 30px; text-align: center;">Técnico: ${user?.email}</p>
        <div style="margin-top:30px; font-size:12px; color:#888;">
          ${terminos.replace(/\n/g, '<br>')}
        </div>
      </div>
    `;

    const { uri } = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(uri, { dialogTitle: `Orden ${numero}` });
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Crear Ticket de Servicio</Text>

      {/* Botón escanear talonario */}
      <TouchableOpacity style={styles.scanButton} onPress={() => setShowScanner(true)}>
        <Text style={styles.scanText}>Escanear Talonario</Text>
      </TouchableOpacity>

      <TextInput style={styles.input} placeholder="Propietario" value={form.propietario} onChangeText={t => setForm({ ...form, propietario: t })} />
      <TextInput style={styles.input} placeholder="Teléfono" value={form.telefono} onChangeText={t => setForm({ ...form, telefono: t })} keyboardType="phone-pad" />
      <TextInput style={styles.input} placeholder="Marca" value={form.marca} onChangeText={t => setForm({ ...form, marca: t })} />
      <TextInput style={styles.input} placeholder="Modelo" value={form.modelo} onChangeText={t => setForm({ ...form, modelo: t })} />
      <TextInput style={styles.input} placeholder="Motor Nro." value={form.motor} onChangeText={t => setForm({ ...form, motor: t })} />
      <TextInput style={styles.input} placeholder="Color" value={form.color} onChangeText={t => setForm({ ...form, color: t })} />
      <TextInput style={styles.input} placeholder="Accesorios" value={form.accesorios} onChangeText={t => setForm({ ...form, accesorios: t })} />
      <TextInput style={styles.input} placeholder="Observaciones" value={form.observaciones} onChangeText={t => setForm({ ...form, observaciones: t })} multiline />

      {/* Trabajos */}
      <Text style={{ fontWeight: 'bold', marginVertical: 10, color: '#c00' }}>Trabajos a realizar</Text>
      {form.trabajos.map((t, i) => (
        <View key={i} style={{ flexDirection: 'row', marginBottom: 10 }}>
          <TextInput
            style={[styles.input, { flex: 2 }]}
            placeholder="Descripción"
            value={t.descripcion}
            onChangeText={text => {
              const nuevos = [...form.trabajos];
              nuevos[i].descripcion = text;
              setForm({ ...form, trabajos: nuevos });
            }}
          />
          <TextInput
            style={[styles.input, { flex: 1, marginLeft: 10 }]}
            placeholder="Gs."
            keyboardType="numeric"
            value={t.monto}
            onChangeText={text => {
              const nuevos = [...form.trabajos];
              nuevos[i].monto = text;
              setForm({ ...form, trabajos: nuevos });
            }}
          />
        </View>
      ))}
      <TouchableOpacity style={styles.addButton} onPress={addTrabajo}>
        <Text style={styles.addText}>+ Agregar trabajo</Text>
      </TouchableOpacity>

      {/* Términos y condiciones */}
      <View style={{ backgroundColor: '#f8f4e3', padding: 16, marginVertical: 20, borderRadius: 6, borderColor: '#c00', borderWidth: 1 }}>
        <Text style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 10 }}>Términos y condiciones</Text>
        <Text style={{ color: '#222', fontSize: 14 }}>{terminos}</Text>
      </View>

      <Text style={{ marginVertical: 20, fontWeight: 'bold' }}>Firma del cliente</Text>
      <SignaturePad onSave={setSignature} />

      <TouchableOpacity style={styles.saveButton} onPress={guardar}>
        <Text style={styles.saveText}>GUARDAR E IMPRIMIR</Text>
      </TouchableOpacity>

      {/* Modal escáner */}
      <ScannerModal visible={showScanner} onClose={() => setShowScanner(false)} onScan={handleScan} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 20 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#c00', textAlign: 'center', marginBottom: 20 },
  scanButton: { backgroundColor: '#000', padding: 18, borderRadius: 10, alignItems: 'center', marginBottom: 20 },
  scanText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  input: { backgroundColor: '#f5f5f5', padding: 15, borderRadius: 8, marginBottom: 12, fontSize: 16 },
  addButton: { backgroundColor: '#eee', padding: 15, borderRadius: 8, alignItems: 'center' },
  addText: { color: '#c00', fontWeight: 'bold' },
  saveButton: { backgroundColor: '#c00', padding: 20, borderRadius: 10, alignItems: 'center', marginVertical: 30 },
  saveText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});
