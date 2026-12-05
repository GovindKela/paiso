package com.paiso.util;

import com.paiso.exception.InvalidRequestException;
import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ProfilePhotoProcessorTest {

    private final ProfilePhotoProcessor processor = new ProfilePhotoProcessor();

    @Test
    void wideImageBecomesCentreCropped256Jpeg() throws IOException {
        // 600x300: left third red, middle green, right third blue. The centre square is mostly green.
        BufferedImage wide = new BufferedImage(600, 300, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = wide.createGraphics();
        g.setColor(Color.RED);
        g.fillRect(0, 0, 200, 300);
        g.setColor(Color.GREEN);
        g.fillRect(200, 0, 200, 300);
        g.setColor(Color.BLUE);
        g.fillRect(400, 0, 200, 300);
        g.dispose();

        byte[] out = processor.toAvatarJpeg(encode(wide, "png"));

        BufferedImage avatar = ImageIO.read(new ByteArrayInputStream(out));
        assertThat(avatar.getWidth()).isEqualTo(256);
        assertThat(avatar.getHeight()).isEqualTo(256);
        assertThat(out[0] & 0xFF).as("JPEG magic").isEqualTo(0xFF);
        assertThat(out[1] & 0xFF).isEqualTo(0xD8);
        Color centre = new Color(avatar.getRGB(128, 128));
        assertThat(centre.getGreen()).isGreaterThan(200);
        assertThat(centre.getRed()).isLessThan(60);
    }

    @Test
    void transparentAreasBecomeWhite() throws IOException {
        BufferedImage transparent = new BufferedImage(100, 100, BufferedImage.TYPE_INT_ARGB); // fully transparent

        BufferedImage avatar = ImageIO.read(new ByteArrayInputStream(processor.toAvatarJpeg(encode(transparent, "png"))));

        Color pixel = new Color(avatar.getRGB(10, 10));
        assertThat(pixel.getRed()).isGreaterThan(240);
        assertThat(pixel.getBlue()).isGreaterThan(240);
    }

    @Test
    void rejectsNonImagesAndUnsupportedFormats() throws IOException {
        assertThatThrownBy(() -> processor.toAvatarJpeg("<svg onload=alert(1)>".getBytes(StandardCharsets.UTF_8)))
                .isInstanceOf(InvalidRequestException.class).hasMessageContaining("JPG, PNG or WebP");
        assertThatThrownBy(() -> processor.toAvatarJpeg(new byte[0]))
                .isInstanceOf(InvalidRequestException.class);

        BufferedImage small = new BufferedImage(10, 10, BufferedImage.TYPE_INT_RGB);
        assertThatThrownBy(() -> processor.toAvatarJpeg(encode(small, "bmp"))).as("BMP is readable by ImageIO but not allowed")
                .isInstanceOf(InvalidRequestException.class);
    }

    private static byte[] encode(BufferedImage image, String format) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, format, out);
        return out.toByteArray();
    }
}
