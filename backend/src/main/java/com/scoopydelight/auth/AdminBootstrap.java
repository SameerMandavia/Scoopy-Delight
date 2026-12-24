package com.scoopydelight.auth;

import com.scoopydelight.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD. There is no sign-up path to the ADMIN role. */
@Component
public class AdminBootstrap implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final AppProperties props;

    AdminBootstrap(UserRepository users, PasswordEncoder encoder, AppProperties props) {
        this.users = users;
        this.encoder = encoder;
        this.props = props;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (users.existsByRole(Role.ADMIN)) {
            return;
        }
        if (props.adminPassword() == null || props.adminPassword().length() < 8) {
            log.warn("No admin account: set ADMIN_PASSWORD (8+ characters) and restart.");
            return;
        }
        users.save(new User("Shop Admin", AuthService.normalise(props.adminEmail()), encoder.encode(props.adminPassword()), Role.ADMIN));
        log.info("Created the admin account.");
    }
}
