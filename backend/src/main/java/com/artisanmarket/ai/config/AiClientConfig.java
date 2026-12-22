package com.artisanmarket.ai.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.time.Duration;

@Configuration
public class AiClientConfig {

    @Value("${app.fastapi.base-url:http://localhost:8000}")
    private String fastApiBaseUrl;

    @Value("${app.fastapi.timeouts.image-enhancement-ms:30000}")
    private int imageTimeoutMs;

    @Value("${app.fastapi.timeouts.voice-catalog-ms:45000}")
    private int voiceTimeoutMs;

    @Value("${app.fastapi.timeouts.pricing-ms:10000}")
    private int pricingTimeoutMs;

    @Bean(name = "fastApiImageClient")
    public RestClient fastApiImageClient() {
        return buildClientWithTimeout(imageTimeoutMs);
    }

    @Bean(name = "fastApiVoiceClient")
    public RestClient fastApiVoiceClient() {
        return buildClientWithTimeout(voiceTimeoutMs);
    }

    @Bean(name = "fastApiPricingClient")
    public RestClient fastApiPricingClient() {
        return buildClientWithTimeout(pricingTimeoutMs);
    }

    @Bean(name = "fastApiHealthClient")
    public RestClient fastApiHealthClient() {
        return buildClientWithTimeout(3000);
    }

    private RestClient buildClientWithTimeout(int timeoutMs) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofMillis(3000));
        factory.setReadTimeout(Duration.ofMillis(timeoutMs));

        return RestClient.builder()
                .baseUrl(fastApiBaseUrl)
                .requestFactory(factory)
                .build();
    }
}
