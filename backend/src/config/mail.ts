export interface MailConfig {
  smtp: {
    host: string;
    port: number;
    secure: boolean;
  };
  imap: {
    host: string;
    port: number;
    secure: boolean;
  };
}

export const defaultMailConfig: MailConfig = {
  smtp: {
    host: process.env.DEFAULT_SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.DEFAULT_SMTP_PORT || '587', 10),
    secure: false,
  },
  imap: {
    host: process.env.DEFAULT_IMAP_HOST || 'imap.gmail.com',
    port: parseInt(process.env.DEFAULT_IMAP_PORT || '993', 10),
    secure: true,
  },
};
