// components/SignaturePad.tsx
import React, { useRef } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import SignatureCanvas from 'react-native-signature-canvas';

export default function SignaturePad({ onSave }: { onSave: (uri: string | null) => void }) {
  const ref = useRef<any>(null);

  const handleOK = (signature: string) => {
    if (signature) {
      onSave(signature);  // Base64 de la firma
      Alert.alert('Firma guardada', 'La firma se adjuntó al ticket');
    }
  };

  const handleEmpty = () => {
    Alert.alert('Firma vacía', 'Por favor, firmá antes de guardar');
  };

  const handleClear = () => {
    onSave(null);  // Limpia la firma
  };

  // CSS personalizado para colores rojo/negro/blanco (stroke negro, fondo blanco)
  const webStyle = `
    .m-signature-pad--body canvas { background-color: #fff !important; }
    .m-signature-pad--body { border: 2px solid #000 !important; }
    .m-signature-pad--footer { display: flex; justify-content: space-around; background-color: #fff; }
    .m-signature-pad--footer .button { 
      background-color: #c00; 
      color: #fff; 
      border: none; 
      padding: 10px 20px; 
      border-radius: 5px; 
      font-weight: bold;
    }
    .m-signature-pad--instructions { color: #000; }
  `;

  return (
    <View style={styles.container}>
      <SignatureCanvas
        ref={ref}
        onOK={handleOK}
        onEmpty={handleEmpty}
        onClear={handleClear}
        descriptionText="Firmá aquí con el dedo"
        clearText="Limpiar"
        confirmText="Guardar"
        webStyle={webStyle}
        imageType="image/png"  // PNG para mejor calidad en impresión
        minWidth={1}
        maxWidth={3}
        autoClear={false}
        style={styles.signatureCanvas}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 300,
    borderWidth: 2,
    borderColor: '#000',
    borderRadius: 10,
    backgroundColor: '#f9f9f9',
    overflow: 'hidden',
    marginBottom: 20,
  },
  signatureCanvas: {
    flex: 1,
  },
});