import nodemailer from "nodemailer";

export async function sendOTPEmail(email: string, otp: string) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://hourbit-web.vercel.app").replace(/\/+$/, "");
  const verifyUrl = siteUrl + "/auth/verify";
  await transporter.sendMail({
    from: '"Hour Bit" <' + process.env.EMAIL_USER + '>',
    to: email,
    subject: "Verify your Hour Bit account",
    text: [
      "Hour Bit account verification", "",
      "Your one-time verification code is: " + otp,
      "This code expires in 10 minutes.", "",
      "Open the verification page: " + verifyUrl, "",
      "Hour Bit will never ask for your password by email. If you did not create this account, you can ignore this message.",
    ].join("\n"),
    html: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Verify your Hour Bit account</title></head>
<body style="margin:0;padding:32px 16px;background-color:#F8F9FC;font-family:Arial,Helvetica,sans-serif;color:#14162B;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;">
    <tr><td style="padding:0 0 20px;text-align:center;"><span style="display:inline-block;font-size:22px;font-weight:700;letter-spacing:-.5px;color:#14162B;">◷ Hour Bit</span></td></tr>
    <tr><td style="padding:32px 28px;background-color:#FFFFFF;border:1px solid #E3E6EF;border-radius:10px;">
      <p style="margin:0 0 8px;font-size:12px;line-height:16px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:#5B6078;">Account verification</p>
      <h1 style="margin:0 0 12px;font-size:24px;line-height:32px;font-weight:600;color:#14162B;">Verify your account</h1>
      <p style="margin:0 0 24px;font-size:14px;line-height:22px;color:#5B6078;">Use this one-time code to finish setting up your Hour Bit account.</p>
      <div style="padding:20px;background-color:#EEF0FF;border-radius:10px;text-align:center;">
        <p style="margin:0 0 8px;font-size:12px;line-height:16px;font-weight:600;color:#3730A3;">Your verification code</p>
        <p style="margin:0;font-family:Courier New,monospace;font-size:36px;line-height:44px;font-weight:700;letter-spacing:8px;color:#14162B;">__OTP__</p>
        <p style="margin:8px 0 0;font-size:12px;line-height:16px;color:#5B6078;">Expires in 10 minutes</p>
      </div>
      <p style="margin:24px 0 18px;font-size:14px;line-height:22px;color:#5B6078;">Enter the code on the verification page. It can only be used once.</p>
      <p style="margin:0 0 24px;text-align:center;"><a href="__VERIFY_URL__" style="display:inline-block;padding:12px 20px;border-radius:10px;background-color:#4F46E5;color:#FFFFFF;font-size:14px;line-height:20px;font-weight:600;text-decoration:none;">Verify account</a></p>
      <div style="border-top:1px solid #E3E6EF;padding-top:16px;"><p style="margin:0;font-size:12px;line-height:18px;color:#5B6078;">Hour Bit will never ask for your password by email. If you did not request this code, you can ignore this message.</p></div>
    </td></tr>
    <tr><td style="padding:20px 8px;text-align:center;font-size:12px;line-height:18px;color:#5B6078;">Hour Bit · Your daily workspace</td></tr>
  </table>
</body>
</html>`.replace("__OTP__", otp).replace("__VERIFY_URL__", verifyUrl),
  });
}


export async function sendExpenseHistoryDeletionOTPEmail(email: string, otp: string) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
  await transporter.sendMail({
    from: '"Hour Bit" <' + process.env.EMAIL_USER + '>',
    to: email,
    subject: "Confirm deletion of your Hour Bit expense history",
    text: [
      "You requested to permanently delete your complete Hour Bit expense history.",
      "",
      "Your verification code is: " + otp,
      "This code expires in 10 minutes and can be used only once.",
      "",
      "If you did not request this, ignore this email. Your expense history will remain unchanged.",
    ].join("\\n"),
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:24px auto;padding:28px;border:1px solid #e5e7eb;border-radius:12px;color:#171717">
      <h2 style="margin:0 0 12px">Confirm expense history deletion</h2>
      <p>You requested to permanently delete your complete Hour Bit expense history.</p>
      <div style="margin:24px 0;padding:20px;text-align:center;background:#f4f4f5;border-radius:10px">
        <div style="font-size:12px;color:#52525b">Your one-time verification code</div>
        <div style="font:700 34px/1.5 monospace;letter-spacing:8px">${otp}</div>
        <div style="font-size:12px;color:#52525b">Expires in 10 minutes</div>
      </div>
      <p style="font-size:13px;color:#52525b">Your data will not be deleted unless you enter this code and confirm deletion in Hour Bit. If you did not request this, ignore this email.</p>
    </div>`,
  });
}
