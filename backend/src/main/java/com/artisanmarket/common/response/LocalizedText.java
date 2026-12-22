package com.artisanmarket.common.response;

public record LocalizedText(String en, String hi) {
    public static LocalizedText of(String en, String hi) {
        return new LocalizedText(en, hi);
    }
}
