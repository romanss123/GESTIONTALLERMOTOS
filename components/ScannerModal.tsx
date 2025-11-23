import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useEffect } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type ScannerModalProps = {
  visible: boolean;
  onClose: () => void;
  onScan: (data: string) => void;
};

export default function ScannerModal({ visible, onClose, onScan }: ScannerModalProps) {
  const [permission, requestPermission] = useCameraPermissions();

  useEffect(() => {
    if (!permission?.granted) requestPermission();
  }, [permission]);

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide">
      <View style={styles.container}>
        {permission?.granted ? (
          <CameraView
            style={StyleSheet.absoluteFillObject}
            onBarcodeScanned={(result: any) => {
              if (result && result.data) {
                onScan(result.data);
                onClose();
              }
            }}
          />
        ) : (
          <Text style={{ color: '#fff', textAlign: 'center', marginTop: 50 }}>
            No hay permiso de cámara
          </Text>
        )}
        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Text style={styles.closeText}>✕ Cerrar</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  closeBtn: { position: 'absolute', top: 50, right: 20, backgroundColor: '#c00', padding: 15, borderRadius: 50 },
  closeText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});
