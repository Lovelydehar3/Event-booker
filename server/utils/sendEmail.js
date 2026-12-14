const nodemailer = require('nodemailer');

const BREVO_SEND_URL = 'https://api.brevo.com/v3/smtp/email';
const SEND_TIMEOUT_MS = 15 * 1000;

let transporter = null;

const escapeHtml = (value = '') =>
    String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');

const parseSender = (from = '') => {
    const match = /^(.+?)\s+<(.*)>$/.exec(String(from || '').trim());

    if (match) {
        return { name: match[1].trim() || 'Eventora', email: match[2].trim() };
    }

    return { name: 'Eventora', email: String(from || '').trim() };
};

const parseRecipient = (to = '') => {
    return { email: String(to || '').trim() };
};

const getBrevoSender = () => {
    return parseSender(process.env.EMAIL_FROM || 'Eventora <noreply@eventora.com>');
};

const sendEmailViaBrevo = async ({ to, subject, html, text }) => {
    if (!process.env.BREVO_API_KEY) {
        throw new Error('Brevo API key is not configured.');
    }

    const payload = {
        sender: getBrevoSender(),
        subject,
        htmlContent: html,
        textContent: text,
        to: [parseRecipient(to)]
    };

    let response;

    try {
        response = await fetch(BREVO_SEND_URL, {
            method: 'POST',
            headers: {
                'api-key': process.env.BREVO_API_KEY,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(SEND_TIMEOUT_MS)
        });
    } catch (error) {
        throw new Error(`Brevo request failed: ${error.message}`);
    }

    const responseBody = await response.text();

    if (!response.ok) {
        throw new Error(`Brevo API error ${response.status}: ${responseBody}`);
    }

    try {
        return JSON.parse(responseBody);
    } catch (error) {
        // Brevo always returns JSON on success; tolerate a proxy that returns an empty body.
        return {};
    }
};

const getTransporter = () => {
    if (transporter) return transporter;

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        const error = new Error('Email service is not configured. Set EMAIL_USER and EMAIL_PASS, or set BREVO_API_KEY.');
        error.code = 'EMAIL_NOT_CONFIGURED';
        throw error;
    }

    const port = Number(process.env.EMAIL_PORT) || 587;
    const host = process.env.EMAIL_HOST;

    transporter = host
        ? nodemailer.createTransport({
            host,
            port,
            secure: process.env.EMAIL_SECURE === 'true' || port === 465,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            },
            connectionTimeout: 10 * 1000,
            greetingTimeout: 10 * 1000,
            socketTimeout: 15 * 1000
        })
        : nodemailer.createTransport({
            service: process.env.EMAIL_SERVICE || 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            },
            connectionTimeout: 10 * 1000,
            greetingTimeout: 10 * 1000,
            socketTimeout: 15 * 1000
        });

    return transporter;
};

const sendEmail = async ({ to, subject, html, text }) => {
    if (!to) throw new Error('An email recipient is required.');

    if (process.env.BREVO_API_KEY) {
        return sendEmailViaBrevo({ to, subject, html, text });
    }

    const mailer = getTransporter();
    const from = process.env.EMAIL_FROM || `Eventora <${process.env.EMAIL_USER}>`;

    return mailer.sendMail({
        from,
        to,
        subject,
        html,
        text
    });
};

const sendOTPEmail = async ({ to, name, otp, purpose, eventTitle }) => {
    const isBooking = purpose === 'event_booking';
    const title = isBooking ? 'Confirm your Eventora booking' : 'Verify your Eventora account';
    const intro = isBooking
        ? `Use the code below to confirm your booking${eventTitle ? ` for <strong>${escapeHtml(eventTitle)}</strong>` : ''}.`
        : 'Use the code below to verify your Eventora account.';

    const html = `
        <div style="font-family: Arial, sans-serif; background: #f7f7f8; padding: 32px 16px;">
            <div style="max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e5e7eb;">
                <div style="background: #111827; color: #ffffff; padding: 24px 32px;">
                    <h2 style="margin: 0; font-size: 20px;">Eventora</h2>
                </div>
                <div style="padding: 32px; text-align: center; color: #111827;">
                    <p style="margin: 0 0 8px; font-size: 16px;">Hi ${escapeHtml(name || 'there')},</p>
                    <h1 style="margin: 0 12px;">${title}</h1>
                    <p style="margin: 0 0 24px; color: #4b5563; line-height: 1.6;">${intro}</p>
                    <div style="display: inline-block; padding: 16px 28px; background: #f3f4f6; border-radius: 12px; font-size: 30px; font-weight: 800; letter-spacing: 8px; color: #111827;">
                        ${escapeHtml(otp)}
                    </div>
                    <p style="margin: 24px 0 0; color: #6b7280; font-size: 14px;">This code expires in 5 minutes and can only be used once.</p>
                    <p style="margin: 8px 0 0; color: #9ca3af; font-size: 12px;">If you did not request this code, you can safely ignore this email.</p>
                </div>
            </div>
        </div>
    `;

    return sendEmail({
        to,
        subject: title,
        html,
        text: `${title}\n\nHi ${name || 'there'},\n\nYour verification code is ${otp}. It expires in 5 minutes.`
    });
};

const sendBookingConfirmationEmail = async ({ to, name, event, bookingId }) => {
    const eventTitle = event?.title || 'your event';
    const eventDate = event?.date
        ? new Date(event.date).toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short' })
        : '';
    const eventLocation = event?.location || '';

    const html = `
        <div style="font-family: Arial, sans-serif; background: #f7f7f8; padding: 32px 16px;">
            <div style="max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e5e7eb;">
                <div style="background: #111827; color: #ffffff; padding: 24px 32px;">
                    <h2 style="margin: 0; font-size: 20px;">Eventora</h2>
                </div>
                <div style="padding: 32px; text-align: center; color: #111827;">
                    <p style="margin: 0 0 8px; font-size: 16px;">Hi ${escapeHtml(name || 'there')},</p>
                    <h1 style="margin: 0 12px;">Your booking is confirmed</h1>
                    <p style="margin: 0 0 24px; color: #4b5563; line-height: 1.6;">
                        Great news! Your booking for <strong>${escapeHtml(eventTitle)}</strong> has been approved.
                    </p>
                    <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
                        ${eventDate ? `<p style="margin: 0 0 8px;"><strong>Date:</strong> ${escapeHtml(eventDate)}</p>` : ''}
                        ${eventLocation ? `<p style="margin: 0 0 8px;"><strong>Venue:</strong> ${escapeHtml(eventLocation)}</p>` : ''}
                        ${bookingId ? `<p style="margin: 0;"><strong>Booking ID:</strong> ${escapeHtml(bookingId)}</p>` : ''}
                    </div>
                    <p style="margin: 0 0 24px; color: #4b5563; line-height: 1.6;">Please carry this email or your booking ID on the day of the event.</p>
                </div>
            </div>
        </div>
    `;

    return sendEmail({
        to,
        subject: `Booking confirmed: ${eventTitle}`,
        html,
        text: `Hi ${name || 'there'},\n\nYour booking for ${eventTitle} is confirmed.\n${eventDate ? `Date: ${eventDate}\n` : ''}${eventLocation ? `Venue: ${eventLocation}\n` : ''}${bookingId ? `Booking ID: ${bookingId}\n` : ''}\nThank you for choosing Eventora.`
    });
};

module.exports = {
    sendEmail,
    sendOTPEmail,
    sendBookingConfirmationEmail
};
