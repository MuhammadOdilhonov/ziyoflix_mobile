import apiService from './apiService';
import devicesAPI from './apiDevices';

/**
 * Webdagi QR-kod orqali kirishni tasdiqlash (WhatsApp/Telegram uslubi).
 * Web /auth/qr/connect/ orqali sessiya ochadi va QR ko'rsatadi;
 * mobil ilova (login bo'lgan) QR'ni skaner qilib shu endpoint bilan tasdiqlaydi.
 */
export const approveQrLogin = async (sessionId: string) => {
  const info = await devicesAPI.getDeviceInfo();
  const res = await apiService.post('/auth/qr/approve/', {
    session_id: sessionId,
    device_id: info.device_id,
  });
  return res.data; // { status: "approved" }
};

/** QR ichidagi matndan session_id ni ajratib oladi. */
export const parseQrPayload = (raw: string): string | null => {
  try {
    const data = JSON.parse(raw);
    if (data?.type === 'login_request' && data?.session_id) {
      return String(data.session_id);
    }
  } catch {
    // JSON bo'lmasa — bizning QR emas
  }
  return null;
};

const apiQr = { approveQrLogin, parseQrPayload };
export default apiQr;
