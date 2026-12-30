import nodemailer from 'nodemailer';

import { env } from "$env/dynamic/private";

const transporter = nodemailer.createTransport({
    host: env.MAILTRAP_HOST,
    port: Number(env.MAILTRAP_PORT),
    auth: { user: env.MAILTRAP_USER, pass: env.MAILTRAP_PASS},
    // The default is minutes, and the user is waiting on the page meanwhile.
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000
});

/**
 * Emails go out after the booking is already saved, so a mail problem must not
 * look like a booking problem. We log it and carry on.
 *
 * @param {{ from?: string, to?: string, subject: string, text: string, html: string }} message
 * @returns {Promise<boolean>} whether the email was sent
 */
const sendBestEffort = async (message) => {
    if (!message.to) {
        console.error('Email skipped, no recipient:', message.subject);
        return false;
    }
    try {
        await transporter.sendMail(message);
        return true;
    } catch (err) {
        console.error('Email failed:', message.subject, err);
        return false;
    }
};

// Email apps ignore stylesheets and most modern CSS, so the look is rebuilt here
// with tables and inline styles. The colours match the ones in src/app.css.
const COLORS = {
    grape: '#6633ee',
    coral: '#ff7a66',
    sun: '#ffcf33',
    ink: '#21123f',
    muted: '#625780',
    mist: '#f1ebff'
};
const FONT = "'Nunito', 'Trebuchet MS', 'Segoe UI', Arial, sans-serif";

/**
 * The shared frame for every email: a coloured header, a highlighted time and a
 * closing line. Values go into the HTML as they are, so escape anything a user typed.
 *
 * @param {{
 *   heading: string, intro: string, when: string, outro: string,
 *   headerColor: string, headingColor: string, whenColor: string, cancelled?: boolean
 * }} params
 */
const emailTemplate = ({ heading, intro, when, outro, headerColor, headingColor, whenColor, cancelled = false }) => `<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${heading}</title>
</head>
<body style="margin: 0; padding: 0; background-color: ${COLORS.mist};">
    <!-- The preview line shown next to the subject in the inbox. -->
    <div style="display: none; max-height: 0; overflow: hidden;">${when}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLORS.mist}">
        <tr>
            <td align="center" style="padding: 32px 16px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="max-width: 520px; background-color: #ffffff; border-radius: 32px; overflow: hidden; font-family: ${FONT};">
                    <tr>
                        <td bgcolor="${headerColor}" style="padding: 40px 32px; background-color: ${headerColor};">
                            <h1 style="margin: 0; color: ${headingColor}; font-family: ${FONT}; font-size: 36px; line-height: 1.1; font-weight: 800;">${heading}</h1>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 32px;">
                            <p style="margin: 0 0 20px; color: ${COLORS.ink}; font-size: 17px; line-height: 1.5;">${intro}</p>
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td bgcolor="${whenColor}" style="padding: 20px 24px; background-color: ${whenColor}; border-radius: 24px; color: ${COLORS.ink}; font-size: 20px; line-height: 1.4; font-weight: 800;${cancelled ? ' text-decoration: line-through;' : ''}">${when.replace(/ (AM|PM)/g, '&nbsp;$1')}</td>
                                </tr>
                            </table>
                            <p style="margin: 20px 0 0; color: ${COLORS.muted}; font-size: 16px; line-height: 1.5;">${outro}</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;

/** @param {{ to: string | null | undefined, when: string, sessionType: string }} params */
export const sendConfirmationEmail = async ({ to, when, sessionType }) => {
    const kind = sessionType === 'online' ? 'online' : 'in-person';
    return sendBestEffort({
        from: env.MAILTRAP_FROM,
        to: to ?? undefined,
        subject: 'Your session is booked',
        text: `You're booked!\n\nYour ${kind} session is on ${when}.\n\nSee you then!`,
        html: emailTemplate({
            heading: "You're booked!",
            intro: `Your ${kind} session is all set for:`,
            when,
            outro: 'See you then!',
            headerColor: COLORS.grape,
            headingColor: '#ffffff',
            whenColor: COLORS.sun
        })
    });
};

/**
 * Sent to the student when their tutor cancels.
 *
 * @param {{ to: string | null | undefined, when: string }} params
 */
export const sendCancellationEmail = async ({ to, when }) => {
    return sendBestEffort({
        from: env.MAILTRAP_FROM,
        to: to ?? undefined,
        subject: 'Your session was cancelled',
        text: `Session cancelled\n\nYour tutor cancelled your session on ${when}.\n\nSorry about that! You can book another time whenever you like.`,
        html: emailTemplate({
            heading: 'Session cancelled',
            intro: 'Your tutor cancelled this session:',
            when,
            outro: 'Sorry about that! You can book another time whenever you like.',
            headerColor: COLORS.coral,
            headingColor: COLORS.ink,
            whenColor: COLORS.mist,
            cancelled: true
        })
    });
};
