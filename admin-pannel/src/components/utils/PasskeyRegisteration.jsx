import React, { useEffect, useState } from "react";
import axios from "axios";
import { startRegistration } from "@simplewebauthn/browser";
import getSwalTheme from "../../utils/Swaltheme";
const PasskeyRegisteration = () => {
  const [userid, setuserid] = useState("");
  const Swal = getSwalTheme();
  useEffect(() => {
    const localid = localStorage.getItem("id");
    setuserid(localid);
  });
  // console.log(userid);

  // base 64 data converted

  const RegisterPasskey = async () => {
    try {
      const rpID = window.location.hostname;
      const origin = window.location.origin;
      const response = await axios.post(
        `${import.meta.env.REACT_APP_BASE_URL}/api/passkey/registerpasskey/${userid}`, // ✅ Send userid in the URL
        { rpID }, // No request body needed
        {
          headers: { "Content-Type": "application/json" },
        }
      );
      const passkeyData = response.data;

      const attResp = await startRegistration({ optionsJSON: passkeyData });

      // const assertion = await navigator.credentials.get(
      //   attResp
      // );
      // if (assertion) {
      //   alert("Passkey already exists on this device.");
      //   return;
      // }

      const verificationResp = await axios.post(
        `${import.meta.env.REACT_APP_BASE_URL}/api/passkey/verifyregistration`,
        { userId: userid, credential: attResp, origin, rpID },
        {
          headers: { "Content-Type": "application/json" },
        }
      );

      // console.log("verificationResp", verificationResp);
      if (verificationResp.status === 200) {
        Swal.fire({
          title: "Passkey Added Successfully",
          text: "Your passkey has been added and saved securely.",
          icon: "success",
        });
      } else {
        Swal.fire({
          icon: "error",
          title: "Passkey Setup Failed",
          text: "We couldn't save your passkey. Please try again.",
        });
      }
    } catch (error) {
      console.log(error);
    }
  };
  return (
    <div>
      <div className="setting-item">
        <span>Passkey Registration</span>
        <button id="Commonbutton" onClick={RegisterPasskey}>
          Register
        </button>
      </div>
    </div>
  );
};

export default PasskeyRegisteration;
