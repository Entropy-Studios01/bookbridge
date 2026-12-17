export type EmailTemplateName =
  | 'WELCOME'
  | 'EMAIL_VERIFICATION'
  | 'PASSWORD_RESET'
  | 'ORDER_CONFIRMATION'
  | 'EXCHANGE_UPDATE'
  | 'BOOK_RECEIVED'
  | 'ACCOUNT_NOTIFICATION';

export interface RenderedEmailTemplate {
  subject: string;
  text: string;
  html: string;
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapHtmlLayout(title: string, bodyHtml: string, appUrl: string): string {
  const safeTitle = escapeHtml(title);
  const safeAppUrl = escapeHtml(appUrl);
  return [
    '<!doctype html>',
    '<html lang="en"><body style="font-family:Arial,sans-serif;background:#FAF7F2;color:#1F2421;padding:24px;">',
    '<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #E6DFD3;border-radius:12px;padding:24px;">',
    '<div style="font-size:18px;font-weight:700;color:#1F6B5C;margin-bottom:12px;">BOOKBRIDGE</div>',
    `<h2 style="margin:0 0 12px 0;font-size:20px;color:#1F2421;">${safeTitle}</h2>`,
    bodyHtml,
    `<hr style="border:none;border-top:1px solid #E6DFD3;margin:20px 0;" />`,
    `<p style="font-size:12px;color:#5C635E;">Visit <a href="${safeAppUrl}" style="color:#1F6B5C;">BOOKBRIDGE</a> · Keep personal phone numbers and home addresses private until handover is confirmed.</p>`,
    '</div></body></html>',
  ].join('');
}

export function renderEmailTemplate(
  template: EmailTemplateName,
  vars: Record<string, string | number | undefined>,
  appUrl = 'http://localhost:3000',
): RenderedEmailTemplate {
  const name = String(vars.name ?? 'Reader');
  const safeName = escapeHtml(name);

  switch (template) {
    case 'WELCOME': {
      const subject = 'Welcome to BOOKBRIDGE';
      const text = `Hi ${name},\n\nWelcome to BOOKBRIDGE! Discover affordable textbooks, free donations, and reader-to-reader exchanges near your campus.\n\nVisit: ${appUrl}`;
      const html = wrapHtmlLayout(
        subject,
        `<p>Hi ${safeName},</p><p>Welcome to <strong>BOOKBRIDGE</strong>! You can now list books for sale, donation, or exchange and connect safely with readers across your campus.</p>`,
        appUrl,
      );
      return { subject, text, html };
    }

    case 'EMAIL_VERIFICATION': {
      const code = String(vars.code ?? '');
      const subject = 'Verify your BOOKBRIDGE email address';
      const text = `Hi ${name},\n\nYour BOOKBRIDGE email verification code is: ${code}\nIt expires in 15 minutes.`;
      const html = wrapHtmlLayout(
        subject,
        `<p>Hi ${safeName},</p><p>Use the verification code below to confirm your email address (valid for 15 minutes):</p><p style="font-size:24px;font-weight:700;letter-spacing:4px;color:#1F6B5C;">${escapeHtml(code)}</p>`,
        appUrl,
      );
      return { subject, text, html };
    }

    case 'PASSWORD_RESET': {
      const code = String(vars.code ?? '');
      const subject = 'BOOKBRIDGE password reset code';
      const text = `Hi ${name},\n\nYour password reset code is: ${code}\nIt expires in 15 minutes. If you did not request this, please ignore this email.`;
      const html = wrapHtmlLayout(
        subject,
        `<p>Hi ${safeName},</p><p>Use this code to reset your password (valid for 15 minutes):</p><p style="font-size:24px;font-weight:700;letter-spacing:4px;color:#1F6B5C;">${escapeHtml(code)}</p><p style="font-size:12px;color:#5C635E;">If you did not request a password reset, you can safely ignore this email.</p>`,
        appUrl,
      );
      return { subject, text, html };
    }

    case 'ORDER_CONFIRMATION': {
      const bookTitle = String(vars.bookTitle ?? 'Book Listing');
      const status = String(vars.status ?? 'REQUESTED');
      const subject = `BOOKBRIDGE Request Update: ${bookTitle}`;
      const text = `Hi ${name},\n\nYour request for "${bookTitle}" is now ${status}.\nCheck details in your BOOKBRIDGE dashboard: ${appUrl}/dashboard/orders`;
      const html = wrapHtmlLayout(
        'Order & Request Update',
        `<p>Hi ${safeName},</p><p>Your request for <strong>${escapeHtml(bookTitle)}</strong> is now <strong>${escapeHtml(status)}</strong>.</p><p>Open your dashboard to coordinate pickup or review updates.</p>`,
        appUrl,
      );
      return { subject, text, html };
    }

    case 'EXCHANGE_UPDATE': {
      const bookTitle = String(vars.bookTitle ?? 'Book Exchange');
      const status = String(vars.status ?? 'PROPOSED');
      const subject = `BOOKBRIDGE Exchange Update: ${bookTitle}`;
      const text = `Hi ${name},\n\nYour book exchange proposal for "${bookTitle}" is now ${status}.\nView details: ${appUrl}/dashboard/exchanges`;
      const html = wrapHtmlLayout(
        'Exchange Proposal Update',
        `<p>Hi ${safeName},</p><p>Your exchange proposal for <strong>${escapeHtml(bookTitle)}</strong> is now <strong>${escapeHtml(status)}</strong>.</p>`,
        appUrl,
      );
      return { subject, text, html };
    }

    case 'BOOK_RECEIVED': {
      const bookTitle = String(vars.bookTitle ?? 'Book Listing');
      const subject = `Handover Completed: ${bookTitle}`;
      const text = `Hi ${name},\n\nThe handover for "${bookTitle}" has been marked COMPLETED on BOOKBRIDGE. Thank you for extending a book's life!`;
      const html = wrapHtmlLayout(
        'Book Handover Completed',
        `<p>Hi ${safeName},</p><p>The handover for <strong>${escapeHtml(bookTitle)}</strong> is now <strong>COMPLETED</strong>. You can leave an honest review in your dashboard.</p>`,
        appUrl,
      );
      return { subject, text, html };
    }

    case 'ACCOUNT_NOTIFICATION':
    default: {
      const title = String(vars.title ?? 'Account Notification');
      const message = String(vars.message ?? 'There is a new update on your BOOKBRIDGE account.');
      const subject = `BOOKBRIDGE: ${title}`;
      const text = `Hi ${name},\n\n${message}\n\nVisit: ${appUrl}`;
      const html = wrapHtmlLayout(
        title,
        `<p>Hi ${safeName},</p><p>${escapeHtml(message)}</p>`,
        appUrl,
      );
      return { subject, text, html };
    }
  }
}
