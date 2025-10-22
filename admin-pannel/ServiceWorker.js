export default function registerServiceWorker() {
  console.log("🔹 Registering Service Workers...");

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      // Register Firebase Messaging Service Worker
      navigator.serviceWorker
        .register("/firebase-messaging-sw.js")
        .then((registration) => {
          console.log(" Firebase Messaging SW Registered:", registration);
        })
        .catch((error) => {
          console.error("Firebase Messaging SW Registration Failed:", error);
        });

      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          console.log("PWA Service Worker Registered:", registration);
        })
        .catch((error) => {
          console.error("PWA Service Worker Registration Failed:", error);
        });
    });
  } else {
    console.warn(" Service Workers are not supported in this browser.");
  }
}
