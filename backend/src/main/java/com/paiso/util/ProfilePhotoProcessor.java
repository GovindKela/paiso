package com.paiso.util;

import com.paiso.exception.InvalidRequestException;
import org.springframework.stereotype.Component;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;
import java.util.Locale;
import java.util.Set;

/**
 * Turns an uploaded image into a safe, small avatar: the format is detected from the bytes (never the
 * client's content type), oversized images are refused before decoding, and the output is a freshly
 * encoded 256x256 centre-cropped JPEG, so EXIF/GPS metadata and any embedded payload are dropped.
 */
@Component
public class ProfilePhotoProcessor {

    public static final String OUTPUT_CONTENT_TYPE = "image/jpeg";
    static final int SIZE = 256;
    private static final long MAX_PIXELS = 40_000_000L; // ~8000x5000; guards against decompression bombs
    private static final Set<String> ALLOWED_FORMATS = Set.of("jpeg", "png", "webp");
    private static final float JPEG_QUALITY = 0.85f;

    public ProfilePhotoProcessor() {
        ImageIO.scanForPlugins(); // registers the WebP reader inside the Spring Boot fat jar
        ImageIO.setUseCache(false); // decode in memory, no temp files
    }

    public byte[] toAvatarJpeg(byte[] upload) {
        BufferedImage source = decode(upload);
        BufferedImage cropped = centreSquare(source);
        return encodeJpeg(scaleTo(cropped, SIZE));
    }

    private static BufferedImage decode(byte[] upload) {
        try (ImageInputStream in = ImageIO.createImageInputStream(new ByteArrayInputStream(upload))) {
            Iterator<ImageReader> readers = in == null ? null : ImageIO.getImageReaders(in);
            if (readers == null || !readers.hasNext()) {
                throw unsupported();
            }
            ImageReader reader = readers.next();
            try {
                if (!ALLOWED_FORMATS.contains(reader.getFormatName().toLowerCase(Locale.ROOT))) {
                    throw unsupported();
                }
                reader.setInput(in, true, true);
                long pixels = (long) reader.getWidth(0) * reader.getHeight(0);
                if (pixels > MAX_PIXELS) {
                    throw new InvalidRequestException("PHOTO_TOO_LARGE", "That image is too large. Use one under 8000 x 5000 pixels.");
                }
                BufferedImage image = reader.read(0);
                if (image == null) {
                    throw unsupported();
                }
                return image;
            } finally {
                reader.dispose();
            }
        } catch (IOException | RuntimeException e) {
            if (e instanceof InvalidRequestException invalid) {
                throw invalid;
            }
            throw unsupported();
        }
    }

    private static BufferedImage centreSquare(BufferedImage image) {
        int side = Math.min(image.getWidth(), image.getHeight());
        return image.getSubimage((image.getWidth() - side) / 2, (image.getHeight() - side) / 2, side, side);
    }

    /** Halves repeatedly before the final step: a single big bicubic jump looks jagged. */
    private static BufferedImage scaleTo(BufferedImage image, int size) {
        BufferedImage current = image;
        int width = image.getWidth();
        do {
            width = Math.max(size, width / 2);
            current = draw(current, width);
        } while (width > size);
        return current;
    }

    private static BufferedImage draw(BufferedImage source, int size) {
        BufferedImage out = new BufferedImage(size, size, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        try {
            g.setColor(Color.WHITE); // transparent PNG/WebP areas become white, not black
            g.fillRect(0, 0, size, size);
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.drawImage(source, 0, 0, size, size, null);
        } finally {
            g.dispose();
        }
        return out;
    }

    private static byte[] encodeJpeg(BufferedImage image) {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (ImageOutputStream out = ImageIO.createImageOutputStream(bytes)) {
            writer.setOutput(out);
            ImageWriteParam param = writer.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            param.setCompressionQuality(JPEG_QUALITY);
            writer.write(null, new IIOImage(image, null, null), param);
        } catch (IOException e) {
            throw new IllegalStateException("JPEG encoding failed", e);
        } finally {
            writer.dispose();
        }
        return bytes.toByteArray();
    }

    private static InvalidRequestException unsupported() {
        return new InvalidRequestException("UNSUPPORTED_PHOTO", "Use a JPG, PNG or WebP image.");
    }
}
