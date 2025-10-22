const express = require("express");
const router = express.Router();
const { authentication } = require("../middleware/auth");
const {
  findemployeedetail,
  userattendance,
  MarkAttendance,
  UnmarkAttendance,
  Getattendance,
  GetUserAttendanceCount,
  viewGetattendance,
  employeeLeaveShowNotification,
  markNotificationsSeen,
  getemployeeNotificationCount,
  CreateOtpAuthEmployeeDevice,
  verifyOtpAuthencatedevice,
} = require("../Controller/employeeController");

router.get("/employeedetail/:id", authentication, findemployeedetail);

router.get("/userattendance/:id", authentication, userattendance);

router.post("/markattendance/:id", authentication, MarkAttendance);

router.put("/unmarkattendance/:id", authentication, UnmarkAttendance);

router.get("/getattendance/:id", authentication, Getattendance);

router.get("/viewuserattendance/:id", authentication, viewGetattendance);
router.get("/getnotificationuser", employeeLeaveShowNotification);
router.put("/markSeenEmployee", markNotificationsSeen);
router.get("/getcountemployeenotification",getemployeeNotificationCount)
router.get("/createotp",authentication,CreateOtpAuthEmployeeDevice)
router.post("/verifyauthencationotp", verifyOtpAuthencatedevice);
module.exports = router;
