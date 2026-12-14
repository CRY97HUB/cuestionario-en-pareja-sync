package com.cry973r.enpareja;

import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.zip.GZIPInputStream;

/**
 * Aplica un parche diferencial ENP1 sobre el APK instalado para
 * reconstruir el APK nuevo byte a byte (así la firma sigue siendo
 * válida). El parche es una lista de trozos: copiar un rango del
 * APK viejo o insertar bytes literales. Sin dependencias de
 * Android, para poder probarlo fuera del teléfono.
 */
public final class DeltaApplier {

    private DeltaApplier() {}

    public static byte[] apply(byte[] oldApk, InputStream patchIn) throws IOException {
        // ENP1: parche sin comprimir. ENP2: cabecera ENP2 seguida del
        // parche ENP1 comprimido con gzip (desde la 1.3).
        byte[] all = readAll(patchIn);
        if (all.length < 4) throw new IOException("Parche no válido");
        String magic = new String(all, 0, 4, StandardCharsets.US_ASCII);
        InputStream body;
        if ("ENP2".equals(magic)) {
            body = new GZIPInputStream(new java.io.ByteArrayInputStream(all, 4, all.length - 4));
        } else if ("ENP1".equals(magic)) {
            body = new java.io.ByteArrayInputStream(all);
        } else {
            throw new IOException("Parche no válido");
        }
        DataInputStream in = new DataInputStream(body);
        byte[] innerMagic = new byte[4];
        in.readFully(innerMagic);
        if (!"ENP1".equals(new String(innerMagic, StandardCharsets.US_ASCII))) {
            throw new IOException("Parche no válido");
        }
        int chunks = in.readInt();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        for (int i = 0; i < chunks; i++) {
            int type = in.readUnsignedByte();
            if (type == 0) {           // copiar del APK viejo
                int offset = in.readInt();
                int length = in.readInt();
                if (offset < 0 || length < 0 || offset + length > oldApk.length) {
                    throw new IOException("Rango fuera del APK");
                }
                out.write(oldApk, offset, length);
            } else if (type == 1) {    // bytes literales
                int length = in.readInt();
                int remaining = length;
                while (remaining > 0) {
                    int n = in.read(buf, 0, Math.min(buf.length, remaining));
                    if (n < 0) throw new IOException("Parche truncado");
                    out.write(buf, 0, n);
                    remaining -= n;
                }
            } else {
                throw new IOException("Trozo desconocido");
            }
        }
        return out.toByteArray();
    }

    private static byte[] readAll(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        return out.toByteArray();
    }

    public static String sha256Hex(byte[] data) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] digest = md.digest(data);
        StringBuilder sb = new StringBuilder(digest.length * 2);
        for (byte b : digest) sb.append(String.format("%02x", b));
        return sb.toString();
    }
}
