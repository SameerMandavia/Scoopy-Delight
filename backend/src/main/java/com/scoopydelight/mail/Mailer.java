package com.scoopydelight.mail;

/** Sends one plain text email. */
public interface Mailer {
    /** False when the shop has not set up email. Ask before promising a customer that a mail is coming. */
    boolean ready();

    void send(String to, String subject, String text);
}
