// lib/whatsapp.ts
export const sendWhatsAppTicket = async (telefono: string, ticketId: string) => {
  const mensaje = `¡Hola! Tu ticket #${ticketId.slice(-6)} fue creado en el taller. Te avisaremos cuando esté listo para retirar. ¡Gracias!`;
  await enviarWhatsApp(telefono, mensaje);
};

export const sendWhatsAppRetiro = async (telefono: string, ticketId: string) => {
  const mensaje = `¡Listo! Tu vehículo con ticket #${ticketId.slice(-6)} ya está terminado. Podés pasar a retirarlo cuando quieras. ¡Gracias por confiar en nosotros!`;
  await enviarWhatsApp(telefono, mensaje);
};

const enviarWhatsApp = async (telefono: string, mensaje: string) => {
  // Reemplazá con tus credenciales de Twilio
  const accountSid = 'TU_ACCOUNT_SID';
  const authToken = 'TU_AUTH_TOKEN';
  const fromNumber = 'whatsapp:+14155238886'; // número de Twilio

  await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + btoa(`${accountSid}:${authToken}`),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      To: `whatsapp:${telefono.startsWith('+') ? '' : '+54'}${telefono.replace(/\D/g, '')}`,
      From: fromNumber,
      Body: mensaje,
    }),
  });
};