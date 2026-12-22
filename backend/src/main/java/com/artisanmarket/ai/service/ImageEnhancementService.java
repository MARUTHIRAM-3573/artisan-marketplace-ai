package com.artisanmarket.ai.service;

import com.artisanmarket.ai.client.FastApiClient;
import com.artisanmarket.ai.dto.ImageEnhancementResult;
import com.artisanmarket.common.exception.ApiException;
import com.artisanmarket.common.media.MediaStorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@Service
public class ImageEnhancementService {

    private static final Logger log = LoggerFactory.getLogger(ImageEnhancementService.class);

    private final FastApiClient fastApiClient;
    private final MediaStorageService mediaStorageService;

    public ImageEnhancementService(FastApiClient fastApiClient, MediaStorageService mediaStorageService) {
        this.fastApiClient = fastApiClient;
        this.mediaStorageService = mediaStorageService;
    }

    public ImageEnhancementResult enhanceImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException("Image file is required", "bad_request", HttpStatus.BAD_REQUEST);
        }

        String contentType = file.getContentType();
        if (contentType == null || (!contentType.startsWith("image/") && !contentType.equals("application/octet-stream"))) {
            throw new ApiException("Only image files (JPEG, PNG, WebP) are supported", "bad_request", HttpStatus.BAD_REQUEST);
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            log.error("Failed to read uploaded image bytes", e);
            throw new ApiException("Could not read uploaded image file", "bad_request", HttpStatus.BAD_REQUEST);
        }

        // Call FastAPI through FastApiClient adapter
        ImageEnhancementResult rawResult = fastApiClient.enhanceImage(bytes, file.getOriginalFilename());

        if (!"done".equalsIgnoreCase(rawResult.status()) || rawResult.enhancedImageUrl() == null) {
            return rawResult; // Return failed result with error code
        }

        // Store the enhanced image in the staging directory and return the public media URL
        try {
            String stagingUrl = mediaStorageService.storeBase64StagingImage(rawResult.enhancedImageUrl(), ".jpg");
            return ImageEnhancementResult.done(stagingUrl);
        } catch (Exception e) {
            log.error("Failed to persist enhanced image to staging storage", e);
            return ImageEnhancementResult.failed("failed_to_save_enhanced_image");
        }
    }
}
