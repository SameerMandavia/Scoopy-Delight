package com.scoopydelight;

import com.scoopydelight.mail.Mailer;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

/** Keeps the emails, so tests can read them. */
public class TestMailer implements Mailer {
    record Mail(String to, String subject, String text) {
    }

    private final BlockingQueue<Mail> mails = new LinkedBlockingQueue<>();
    volatile boolean ready = true;

    @Override
    public boolean ready() {
        return ready;
    }

    @Override
    public void send(String to, String subject, String text) {
        mails.add(new Mail(to, subject, text));
    }

    /** The next email, or null if none comes. */
    Mail next(int seconds) throws InterruptedException {
        return mails.poll(seconds, TimeUnit.SECONDS);
    }

    void clear() {
        mails.clear();
        ready = true;
    }
}
