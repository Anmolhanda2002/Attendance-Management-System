import React from "react";
const Detailemployee = React.lazy(
  () => import("../Pages/HrUser/DashBoard/Detail")
);
const EmployeeProfileEdit = React.lazy(
  () => import("../Pages/ProfileEdit/ProfileEdit")
);
import "../scss/css/ADDDepartment&Designation.css";
import "../scss/css/button.css";
import "../scss/css/MultiForm.css";
import "../scss/css/HeaderDiv.css";
import "../scss/css/SingleForm.css";
import "../scss/css/table.css";
import { element } from "prop-types";

// import LeaveNotification from "../Users/Leave/LeaveNotification";

const EmployeeAttendance = React.lazy(
  () => import("../Pages/HrUser/Attendance/Attendance")
);

const AdminSetting = React.lazy(() => import("../components/Common/Setting"));
const EmployeeLeave = React.lazy(
  () => import("../Pages/HrUser/ApplyLeave/EmployeeLeave")
);
const EmployeeApplyLeave = React.lazy(
  () => import("../Pages/HrUser/ApplyLeave/ApplyLeave")
);

const EmployeeAssignDocument = React.lazy(
  () => import("../Pages/HrUser/AssignDocument/AssignDocuement")
);

const InventoryAssign = React.lazy(
  () => import("../Pages/HrUser/AssignInventory/AssignInventory")
);

const EmployeeApproveLeaveNotificationPage = React.lazy(
  () => import("../Pages/Notification/Employee/Employee")
);

// daily task

const DailyTaskStatus = React.lazy(
  () => import("../Pages/HrUser/DailyTaskStatus/DailyTask")
);
const AddDailyTask = React.lazy(
  () => import("../Pages/HrUser/DailyTaskStatus/AddDailyTask")
);
const EditDailyTask = React.lazy(
  () => import("../Pages/HrUser/DailyTaskStatus/AddDailyTask")
);

const ManagerEditTask = React.lazy(
  () => import("../Pages/HrUser/ManageDailyTask/AdminEditDailyTaskEdit")
);
const routes = [
  { path: "/employeedetail", name: "Dashboard", element: Detailemployee },
  {
    path: "/employeeAttendance",
    name: "Employee Attendance",
    element: EmployeeAttendance,
  },
  {
    path: "/empeditprofile/:id",
    name: "Edit Profile",
    element: EmployeeProfileEdit,
  },
  { path: "/employeeleave", name: "Employee Leave", element: EmployeeLeave },
  {
    path: "/employeeapplyleave",
    name: "Apply Leave",
    element: EmployeeApplyLeave,
  },
  {
    path: "/employeeassigndocument",
    name: "Assigned Document",
    element: EmployeeAssignDocument,
  },
  // {
  //   path: "/employeeleaveNotificaton",
  //   name: "Leave Notificaiton",
  //   element: LeaveNotification,
  // },
  { path: "/employeesetting", name: "Setting", element: AdminSetting },
  {
    path: "/employeeassignInventory",
    name: "My Inventory",
    element: InventoryAssign,
  },
  {
    path: "/employeeNotification",
    name: "Notification",
    element: EmployeeApproveLeaveNotificationPage,
  },
  {
    path: "/adddailytask",
    name: "Add Task",
    element: AddDailyTask,
  },
  {
    path: "/editdailytask/:id",
    name: "Edit Task",
    element: EditDailyTask,
  },
  {
    path: "/dailytaskstatus",
    name: "Daily Task Status",
    element: DailyTaskStatus,
  },
  {
    path: "/manageredittask/:id",
    name: "Edit Daily Task",
    element: ManagerEditTask,
  },
  {
    path: "/managedailytask",
    name: "Manage Daily Task",
    element: React.lazy(
      () => import("../Pages/HrUser/ManageDailyTask/ManageDailyTask")
    ),
  },

  {
    path: "/teamleaderManageTask",
    name: "Manage Task",
    element: React.lazy(
      () => import("../Pages/HrUser/ManageDailyTask/TeamLeaderManageTask")
    ),
  },
];

export default routes;
