/**
 * Gerador oficial de BR Code / EMV Pix (padrão Banco Central do Brasil)
 * com cálculo real de CRC16-CCITT (0x1021), compatível com todos os bancos brasileiros.
 */

function tlv(id: string, value: string): string {
  const len = String(value.length).padStart(2, "0");
  return `${id}${len}${value}`;
}

function sanitizeAscii(text: string, maxLen: number): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .trim()
    .slice(0, maxLen)
    .toUpperCase();
}

function crc16CCITT(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function generateDirectPixBRCode(params: {
  pixKey: string;
  merchantName: string;
  merchantCity: string;
  amount: number;
  txid: string;
}): string {
  const key = params.pixKey.trim();
  const name = sanitizeAscii(params.merchantName || "MAHILA ESSENCE", 25) || "MAHILA ESSENCE";
  const city = sanitizeAscii(params.merchantCity || "SAO PAULO", 15) || "SAO PAULO";
  const txid = params.txid.replace(/[^a-zA-Z0-9]/g, "").slice(0, 25) || "MAHILA";

  const merchantAccountInfo = tlv(
    "26",
    tlv("00", "br.gov.bcb.pix") + tlv("01", key)
  );

  const additionalData = tlv("62", tlv("05", txid));

  const payloadWithoutCrc =
    tlv("00", "01") +
    merchantAccountInfo +
    tlv("52", "0000") +
    tlv("53", "986") +
    (params.amount > 0 ? tlv("54", params.amount.toFixed(2)) : "") +
    tlv("58", "BR") +
    tlv("59", name) +
    tlv("60", city) +
    additionalData +
    "6304";

  const crc = crc16CCITT(payloadWithoutCrc);
  return `${payloadWithoutCrc}${crc}`;
}
