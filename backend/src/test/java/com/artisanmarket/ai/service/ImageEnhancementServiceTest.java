package com.artisanmarket.ai.service;

import com.artisanmarket.ai.client.FastApiClient;
import com.artisanmarket.ai.dto.ImageEnhancementResult;
import com.artisanmarket.common.exception.ApiException;
import com.artisanmarket.common.media.MediaStorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ImageEnhancementServiceTest {

    @Mock
    private FastApiClient fastApiClient;

    @Mock
    private MediaStorageService mediaStorageService;

    private ImageEnhancementService imageEnhancementService;

    @BeforeEach
    void setUp() {
        imageEnhancementService = new ImageEnhancementService(fastApiClient, mediaStorageService);
    }

    @Test
    void enhanceImage_success() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "cup.jpg", "image/jpeg", new byte[]{1, 2, 3, 4}
        );

        when(fastApiClient.enhanceImage(any(byte[].class), anyString()))
                .thenReturn(ImageEnhancementResult.done("data:image/jpeg;base64,AQIDBA=="));
        when(mediaStorageService.storeBase64StagingImage(anyString(), anyString()))
                .thenReturn("/media/staging/enhanced-cup-123.jpg");

        ImageEnhancementResult result = imageEnhancementService.enhanceImage(file);

        assertNotNull(result);
        assertEquals("done", result.status());
        assertEquals("/media/staging/enhanced-cup-123.jpg", result.enhancedImageUrl());
        assertNull(result.error());
    }

    @Test
    void enhanceImage_nullOrEmptyFile_throwsBadRequest() {
        MockMultipartFile emptyFile = new MockMultipartFile(
                "file", "empty.jpg", "image/jpeg", new byte[0]
        );

        ApiException ex1 = assertThrows(ApiException.class, () -> imageEnhancementService.enhanceImage(null));
        assertEquals(HttpStatus.BAD_REQUEST, ex1.getStatus());

        ApiException ex2 = assertThrows(ApiException.class, () -> imageEnhancementService.enhanceImage(emptyFile));
        assertEquals(HttpStatus.BAD_REQUEST, ex2.getStatus());
    }

    @Test
    void enhanceImage_invalidContentType_throwsBadRequest() {
        MockMultipartFile pdfFile = new MockMultipartFile(
                "file", "doc.pdf", "application/pdf", new byte[]{1, 2, 3}
        );

        ApiException ex = assertThrows(ApiException.class, () -> imageEnhancementService.enhanceImage(pdfFile));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertTrue(ex.getMessage().contains("Only image files"));
    }

    @Test
    void enhanceImage_fastApiFailure_returnsFailedResult() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "cup.jpg", "image/jpeg", new byte[]{1, 2, 3}
        );

        when(fastApiClient.enhanceImage(any(byte[].class), anyString()))
                .thenReturn(ImageEnhancementResult.failed("processing_timeout"));

        ImageEnhancementResult result = imageEnhancementService.enhanceImage(file);

        assertNotNull(result);
        assertEquals("failed", result.status());
        assertEquals("processing_timeout", result.error());
        assertNull(result.enhancedImageUrl());
        verify(mediaStorageService, never()).storeBase64StagingImage(anyString(), anyString());
    }
}
