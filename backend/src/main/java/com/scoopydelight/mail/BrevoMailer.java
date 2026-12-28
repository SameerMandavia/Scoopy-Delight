package com.scoopydelight.mail;

import com.scoopydelight.config.AppProperties;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Email through Brevo's web API. Not SMTP: Render's free plan blocks the SMTP ports.
 * Without a key, a shop on localhost writes the mail to the log instead, so it can be tried out.
 */
@Component
class BrevoMailer implements Mailer {
    private static final Logger log = LoggerFactory.getLogger(BrevoMailer.class);

    private final AppProperties props;
    private final RestClient http;

    BrevoMailer(AppProperties props) {
        this.props = props;
        var timeouts = new SimpleClientHttpRequestFactory();
        timeouts.setConnectTimeout(Duration.ofSeconds(5));
        timeouts.setReadTimeout(Duration.ofSeconds(15));
        this.http = RestClient.builder().baseUrl("https://api.brevo.com/v3").requestFactory(timeouts).build();
    }

    private boolean hasKey() {
        return !props.mailApiKey().isBlank() && !props.mailFrom().isBlank();
    }

    /** Mails can hold secret links, so the log is only used on a developer's own computer. */
    private boolean onLocalhost() {
        return props.siteUrl().startsWith("http://localhost");
    }

    @Override
    public boolean ready() {
        return hasKey() || onLocalhost();
    }

    @Override
    public void send(String to, String subject, String text) {
        if (hasKey()) {
            http.post().uri("/smtp/email").header("api-key", props.mailApiKey()).contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("sender", Map.of("name", "Scoopy Delight", "email", props.mailFrom()),
                            "to", List.of(Map.of("email", to)), "subject", subject, "textContent", text))
                    .retrieve().toBodilessEntity();
        } else if (onLocalhost()) {
            log.info("Email is not set up, so this one is only shown here.\nTo: {}\nSubject: {}\n\n{}", to, subject, text);
        }
    }
}
