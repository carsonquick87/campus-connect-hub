import nodemailer from "nodemailer";

import { env } from "../config/env.js";

let transporter = null;

export const isMailerConfigured = () =>
  Boolean(env.smtpHost && env.smtpPort && env.smtpUser && env.smtpPass && env.smtpFrom);

const getTransporter = () => {
  if (!isMailerConfigured()) {
    return null;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  }

  return transporter;
};

export const sendOtpEmail = async ({ to, otp }) => {
  const subject = "IU Campus Feed password reset OTP";
  const text = `Your IU Campus Feed OTP is ${otp}. It will expire in 10 minutes.`;

  if (!isMailerConfigured()) {
    return {
      delivered: false,
      previewOtp: otp,
      message: "SMTP is not configured, so OTP is shown in preview mode for development.",
    };
  }

  await getTransporter().sendMail({
    from: env.smtpFrom,
    to,
    subject,
    text,
  });

  return {
    delivered: true,
    message: "OTP sent successfully to your IU email.",
  };
};
