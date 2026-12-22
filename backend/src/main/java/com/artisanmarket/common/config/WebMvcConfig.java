package com.artisanmarket.common.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    private static final Logger log = LoggerFactory.getLogger(WebMvcConfig.class);

    private final Path rootPath;
    private final String baseUrl;

    public WebMvcConfig(
            @Value("${app.media.storage-path:./media}") String storagePath,
            @Value("${app.media.base-url:/media}") String baseUrl
    ) {
        this.rootPath = Paths.get(storagePath).toAbsolutePath().normalize();
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String pattern = baseUrl + "/**";
        String location = "file:" + rootPath.toString().replace('\\', '/') + "/";
        log.info("Registering media resource handler: {} -> {}", pattern, location);
        registry.addResourceHandler(pattern)
                .addResourceLocations(location);
    }
}
