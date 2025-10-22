const app = require("../index");

function CookieLengthGenerator() {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let cookie = "";
  for (let i = 0; i < 18; i++) {
    cookie += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return cookie;
}

module.exports = {
  CookieLengthGenerator,
};
