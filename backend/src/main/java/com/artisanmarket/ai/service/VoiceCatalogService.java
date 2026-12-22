package com.artisanmarket.ai.service;

import com.artisanmarket.ai.client.FastApiClient;
import com.artisanmarket.ai.dto.VoiceCatalogResult;
import com.artisanmarket.common.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@Service
public class VoiceCatalogService {

    private static final Logger log = LoggerFactory.getLogger(VoiceCatalogService.class);

    private final FastApiClient fastApiClient;

    public VoiceCatalogService(FastApiClient fastApiClient) {
        this.fastApiClient = fastApiClient;
    }

    public VoiceCatalogResult transcribeAndGenerateCatalog(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException("Audio recording file is required", "bad_request", HttpStatus.BAD_REQUEST);
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            log.error("Failed to read audio file bytes", e);
            throw new ApiException("Could not read uploaded audio file", "bad_request", HttpStatus.BAD_REQUEST);
        }

        // Forward to FastApiClient (temporary audio is processed and discarded)
        return fastApiClient.transcribeCatalog(bytes, file.getOriginalFilename());
    }
}
