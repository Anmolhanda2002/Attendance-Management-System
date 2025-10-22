import { useEffect } from "react";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import BirthdayVedio from "../../../../assets/BirthdayVedio.mp4";

const MySwal = withReactContent(Swal);

export default function BirthdayVedioPopup({ showBirthdayMessage, onClose }) {
  useEffect(() => {
    console.log("🎉 showBirthdayMessage:", showBirthdayMessage);
    console.log("🎥 BirthdayVedio:", BirthdayVedio);

    if (showBirthdayMessage) {
      MySwal.fire({
        html: (
          <video
            src={BirthdayVedio}
            autoPlay
            loop
            muted
            controls
            style={{
              width: "100%",
              height: "auto",
              maxHeight: "300px",
              borderRadius: "8px",
            }}
          />
        ),
        width: "600px",
        showConfirmButton: true,
        confirmButtonText: "Close",
        backdrop: "rgba(0, 0, 0, 0.7)",
        background: "transparent",
        allowOutsideClick: false,
        allowEscapeKey: false,
        customClass: {
          popup: "rounded-xl shadow-lg",
        },
      }).then(() => {
        if (onClose) onClose();
      });
    }
  }, [showBirthdayMessage]);

  return null;
}
