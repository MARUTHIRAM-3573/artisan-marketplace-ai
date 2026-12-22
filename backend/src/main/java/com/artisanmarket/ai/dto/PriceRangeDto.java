package com.artisanmarket.ai.dto;

import java.math.BigDecimal;

public record PriceRangeDto(
        BigDecimal min,
        BigDecimal max
) {}
