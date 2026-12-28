package com.scoopydelight.config;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class TimeConfig {
    /** Injected instead of calling Instant.now(), so time rules can be tested. */
    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }
}
