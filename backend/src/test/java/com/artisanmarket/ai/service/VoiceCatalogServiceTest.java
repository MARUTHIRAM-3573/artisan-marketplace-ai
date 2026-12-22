package com.artisanmarket.ai.service;

import com.artisanmarket.ai.client.FastApiClient;
import com.artisanmarket.ai.dto.CatalogFieldsDto;
import com.artisanmarket.ai.dto.VoiceCatalogResult;
import com.artisanmarket.common.exception.ApiException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class VoiceCatalogServiceTest {

    @Mock
    private FastApiClient fastApiClient;

    private VoiceCatalogService voiceCatalogService;

    @BeforeEach
    void setUp() {
        voiceCatalogService = new VoiceCatalogService(fastApiClient);
    }

    @Test
    void transcribeAndGenerateCatalog_success() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "voice.wav", "audio/wav", new byte[]{1, 2, 3, 4}
        );

        CatalogFieldsDto catalog = new CatalogFieldsDto(
                "Handcrafted Silk Saree",
                "हस्तनिर्मित सिल्क साड़ी",
                "Woven with natural zari",
                "पारंपरिक जरी से बुनी गई",
                "textiles",
                List.of("Silk"),
                List.of("handwoven")
        );

        when(fastApiClient.transcribeCatalog(any(byte[].class), anyString()))
                .thenReturn(VoiceCatalogResult.done("Handcrafted silk saree", catalog));

        VoiceCatalogResult result = voiceCatalogService.transcribeAndGenerateCatalog(file);

        assertNotNull(result);
        assertEquals("done", result.status());
        assertEquals("Handcrafted silk saree", result.recognizedText());
        assertNotNull(result.catalog());
        assertEquals("textiles", result.catalog().category());
        verify(fastApiClient, times(1)).transcribeCatalog(any(byte[].class), eq("voice.wav"));
    }

    @Test
    void transcribeAndGenerateCatalog_emptyFile_throwsBadRequest() {
        MockMultipartFile emptyFile = new MockMultipartFile(
                "file", "empty.wav", "audio/wav", new byte[0]
        );

        ApiException ex = assertThrows(ApiException.class, () -> voiceCatalogService.transcribeAndGenerateCatalog(emptyFile));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
    }
}
