package com.artisanmarket.ai.dto;

public record VoiceCatalogResult(
        String status,
        String recognizedText,
        CatalogFieldsDto catalog,
        String error
) {
    public static VoiceCatalogResult done(String recognizedText, CatalogFieldsDto catalog) {
        return new VoiceCatalogResult("done", recognizedText, catalog, null);
    }

    public static VoiceCatalogResult failed(String error) {
        return new VoiceCatalogResult("failed", null, null, error);
    }
}
