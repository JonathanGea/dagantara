package com.dagantara.backend.modules.payment.service;

import com.dagantara.backend.common.exception.ApiException;
import jakarta.servlet.http.Part;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;
import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/** Private local object storage. A key is never returned as an HTTP URL. */
@Component
public class PaymentProofStorage {
    private static final Logger LOG = LoggerFactory.getLogger(PaymentProofStorage.class);
    private static final int MAX_BYTES = 5 * 1024 * 1024;
    private final Path directory;

    public PaymentProofStorage(@Value("${app.payment.proof-directory}") Path directory) {
        this.directory = directory.toAbsolutePath().normalize();
    }

    public StoredProof write(Part part) {
        if (part.getSize() <= 0 || part.getSize() > MAX_BYTES) throw invalid();
        byte[] bytes;
        try (var in = part.getInputStream()) { bytes = in.readNBytes(MAX_BYTES + 1); }
        catch (IOException e) { throw invalid(); }
        if (bytes.length == 0 || bytes.length > MAX_BYTES) throw invalid();
        String type = imageType(bytes);
        String key = UUID.randomUUID().toString();
        Path target = directory.resolve(key).normalize();
        if (!target.getParent().equals(directory)) throw invalid();
        try {
            Files.createDirectories(directory);
            Files.write(target, bytes, StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);
        } catch (IOException e) {
            LOG.warn("Could not store a payment proof");
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "PAYMENT_STORAGE_ERROR",
                    "Could not save payment proof");
        }
        return new StoredProof(key, type, bytes.length, sha256(bytes));
    }

    public byte[] read(String key) {
        if (key == null || !key.matches("[0-9a-fA-F-]{36}")) throw notFound();
        try {
            Path target = directory.resolve(key).normalize();
            if (!target.getParent().equals(directory)) throw notFound();
            byte[] bytes = Files.readAllBytes(target);
            if (bytes.length == 0 || bytes.length > MAX_BYTES) throw notFound();
            return bytes;
        } catch (IOException e) { throw notFound(); }
    }

    public void discard(String key) {
        if (key == null || !key.matches("[0-9a-fA-F-]{36}")) return;
        try { Files.deleteIfExists(directory.resolve(key).normalize()); }
        catch (IOException e) { LOG.warn("Could not remove an inactive payment proof"); }
    }

    private static String imageType(byte[] bytes) {
        try (var stream = new MemoryCacheImageInputStream(new ByteArrayInputStream(bytes))) {
            var readers = ImageIO.getImageReaders(stream);
            if (!readers.hasNext()) throw invalid();
            var reader = readers.next();
            try {
                String type = switch (reader.getFormatName().toLowerCase(Locale.ROOT)) {
                    case "png" -> "image/png";
                    case "jpeg" -> "image/jpeg";
                    case "webp" -> "image/webp";
                    default -> throw invalid();
                };
                reader.setInput(stream, false, true);
                if (reader.getNumImages(true) < 1) throw invalid();
                int stride = Math.ceilDiv(Math.max(reader.getWidth(0), reader.getHeight(0)), 2048);
                var params = reader.getDefaultReadParam();
                params.setSourceSubsampling(stride, stride, 0, 0);
                reader.read(0, params);
                return type;
            } finally { reader.dispose(); }
        } catch (IOException | RuntimeException e) { throw invalid(); }
    }

    private static String sha256(byte[] bytes) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes)); }
        catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
    private static ApiException invalid() {
        return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PAYMENT_PROOF",
                "Payment proof must be a readable PNG, JPEG, or WebP image up to 5 MiB");
    }
    private static ApiException notFound() { return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Resource not found"); }

    public record StoredProof(String objectKey, String contentType, long byteSize, String sha256) { }
}
