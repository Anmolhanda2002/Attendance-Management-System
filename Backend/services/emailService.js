const nodemailer = require("nodemailer");

// ✅ Create transporter with MailerSend SMTP
const transporter = nodemailer.createTransport({
  host: "smtp.mailersend.net",
  port: 587, // TLS port
  secure: false, // true if using 465
  auth: {
    user: "MS_x6r9PO@test-z0vklo6r6mvl7qrx.mlsender.net", 
    pass: "mssp.kNEY7w9.3zxk54vkv91ljy6v.gxC7gTe" 
  },
});

// ✅ Send OTP function
const sendPasswordResetEmail = async (email, otp) => {
  try {
    const mailOptions = {
      from: "MS_x6r9PO@test-z0vklo6r6mvl7qrx.mlsender.net",
      to: email,
      subject: "Password Reset OTP",
      text: `Your OTP is ${otp}. It will expire in 5 minutes.`,
    };

    const info = await transporter.sendMail(mailOptions);

    // console.log("✅ Email sent:", info.response);
    return true;
  } catch (err) {
    console.error("❌ Error sending email:", err.message);
    return false;
  }
};

module.exports = { sendPasswordResetEmail };
