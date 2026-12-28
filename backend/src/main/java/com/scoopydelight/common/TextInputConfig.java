package com.scoopydelight.common;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.deser.std.StdScalarDeserializer;
import com.fasterxml.jackson.databind.deser.std.StringDeserializer;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.boot.autoconfigure.jackson.Jackson2ObjectMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Postgres cannot store the invisible character NUL (code 0) in text, so it is refused at the door, for every field at once. */
@Configuration
class TextInputConfig implements WebMvcConfigurer {
    private static ApiException refused() {
        return ApiException.badRequest("The text contains a character that is not allowed.");
    }

    static class SafeText extends StdScalarDeserializer<String> {
        SafeText() {
            super(String.class);
        }

        @Override
        public String deserialize(JsonParser parser, DeserializationContext context) throws IOException {
            String text = StringDeserializer.instance.deserialize(parser, context);
            if (text != null && text.indexOf('\0') >= 0) {
                throw refused();
            }
            return text;
        }
    }

    @Bean
    Jackson2ObjectMapperBuilderCustomizer safeText() {
        return builder -> builder.deserializerByType(String.class, new SafeText());
    }

    /** The same rule for text in the address bar. Tomcat already refuses it in the path. */
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
                if (request.getQueryString() != null && request.getQueryString().contains("%00")) {
                    throw refused();
                }
                return true;
            }
        });
    }
}
