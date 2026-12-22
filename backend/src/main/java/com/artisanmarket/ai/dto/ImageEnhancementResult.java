package com.artisanmarket.ai.dto;

public record ImageEnhancementResult(
        String status,
        String enhancedImageUrl,
        String error
) {
    public static ImageEnhancementResult done(String enhancedImageUrl) {
        return new ImageEnhancementResult("done", enhancedImageUrl, null);
    }

    public static ImageEnhancementResult failed(String error) {
        return new ImageEnhancementResult("failed", null, error);
    }
}
