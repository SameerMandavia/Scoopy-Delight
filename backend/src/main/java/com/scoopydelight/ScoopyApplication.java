package com.scoopydelight;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class ScoopyApplication {
    public static void main(String[] args) {
        SpringApplication.run(ScoopyApplication.class, args);
    }
}
