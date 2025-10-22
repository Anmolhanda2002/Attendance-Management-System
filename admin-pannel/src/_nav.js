import React, { useEffect } from "react";
import CIcon from "@coreui/icons-react";
import {
  cilDrop,
  cilGraph,
  cilPencil,
  cilSitemap,
  cilInstitution,
  cilSpeedometer,
  cilChart,
  cilHome,
  cilUser,
  cilScreenDesktop,
  cilExternalLink,
  cilPuzzle,
  cilChartLine,
  cilCog,
  cilGift,
  cilBadge,
  cilLibrary,
  cilClipboard,
  cilSpreadsheet,
  cilCalendar,
  cilCalendarCheck,
} from "@coreui/icons";
import { CNavGroup, CNavItem } from "@coreui/react";
import { components } from "react-select";

// import LeaveNotification from "./HR/view/LeaveNotification/LeaveNotification";
// import AdminLeaveNotification from "./views/Mycomonponets/AdminLeaveNotification/LeaveNotification";

const adminNav = [
  {
    component: CNavItem,
    name: "Dashboard",
    to: "/dashboard",
    icon: <CIcon icon={cilChart} customClassName="nav-icon" />,
  },

  {
    component: CNavItem,
    name: "Employees",
    to: "/allemployee",
    icon: <CIcon icon={cilUser} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Department",
    to: "/alldepartment",
    icon: <CIcon icon={cilSitemap} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Designation",
    to: "/alldesignation",
    icon: <CIcon icon={cilBadge} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Attendance",
    to: "/attendance",
    icon: <CIcon icon={cilChartLine} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Manage Leave",
    to: "/adminapproveleave",
    icon: <CIcon icon={cilCalendarCheck} customClassName="nav-icon" />,
    // badge: {
    //   color: "danger",
    //   text: <AdminLeaveNotification />,
    // },
  },
  {
    component: CNavItem,
    name: "Manage Daily Task",
    to: "/adminmanage_daily_task",
    icon: <CIcon icon={cilExternalLink} customClassName="nav-icon" />,
  },

  {
    component: CNavItem,
    name: "Logs",
    to: "/adminlog",
    icon: <CIcon icon={cilCog} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "My Inventory",
    to: "/myadmininventory",
    icon: <CIcon icon={cilLibrary} customClassName="nav-icon" />,
  },

  {
    component: CNavItem,
    name: "Manage Message",
    to: "/managemessage",
    icon: <CIcon icon={cilGift} customClassName="nav-icon" />,
  },

  {
    component: CNavGroup,
    name: "Inventory",
    icon: <CIcon icon={cilPuzzle} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: "Category",
        to: "/category",
        icon: <CIcon icon={cilGraph} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: "Inventory",
        to: "/inventory",
        icon: <CIcon icon={cilHome} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: "Assign Inventory",
        to: "/assign_inventory",
        icon: <CIcon icon={cilScreenDesktop} customClassName="nav-icon" />,
      },
    ],
  },
  {
    component: CNavGroup,
    name: "Stock Manager",
    icon: <CIcon icon={cilExternalLink} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: "List",
        to: "/grocery_category",
        icon: <CIcon icon={cilHome} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: "Category",
        to: "/stock_category",
        icon: <CIcon icon={cilGraph} customClassName="nav-icon" />,
      },
    ],
  },
  {
    component: CNavItem,
    name: "Manage Document",
    to: "/managedocument",
    icon: <CIcon icon={cilClipboard} customClassName="nav-icon" />,
  },

  // expense
  {
    component: CNavGroup,
    name: "Expense Manager",
    icon: <CIcon icon={cilSpreadsheet} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: "List",
        to: "/expensemanager",
        icon: <CIcon icon={cilHome} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: "Expense Type",
        to: "/expense_type",
        icon: <CIcon icon={cilGraph} customClassName="nav-icon" />,
      },
    ],
  },
  {
    component: CNavItem,
    name: "Settings",
    to: "/admin_settings",
    icon: <CIcon icon={cilScreenDesktop} customClassName="nav-icon" />,
  },
];

// manager nav bar

const managerNav = [
  {
    component: CNavItem,
    name: "Dashboard",
    to: "/employeedetail",
    icon: <CIcon icon={cilSpeedometer} customClassName="nav-icon" />,
  },

  {
    component: CNavItem,
    name: "Attendance",
    to: "/employeeAttendance",
    icon: <CIcon icon={cilInstitution} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Apply Leave",
    to: "/employeeleave",
    icon: <CIcon icon={cilCalendar} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Assigned Document",
    to: "/employeeassigndocument",
    icon: <CIcon icon={cilClipboard} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "My Inventory",
    to: "/employeeassignInventory",
    icon: <CIcon icon={cilCog} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Add Today Task",
    to: "/dailytaskstatus",
    icon: <CIcon icon={cilPuzzle} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Daily Task Status",
    to: "/managedailytask",
    icon: <CIcon icon={cilExternalLink} customClassName="nav-icon" />,
  },
];

//employee nav
const userNav = [
  {
    component: CNavItem,
    name: "Dashboard",
    to: "/employeedetail",
    icon: <CIcon icon={cilSpeedometer} customClassName="nav-icon" />,
  },

  {
    component: CNavItem,
    name: "Attendance",
    to: "/employeeAttendance",
    icon: <CIcon icon={cilInstitution} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Apply Leave",
    to: "/employeeleave",
    icon: <CIcon icon={cilCalendar} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Assigned Document",
    to: "/employeeassigndocument",
    icon: <CIcon icon={cilClipboard} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "My Inventory",
    to: "/employeeassignInventory",
    icon: <CIcon icon={cilCog} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Daily Task Status",
    to: "/dailytaskstatus",
    icon: <CIcon icon={cilPuzzle} customClassName="nav-icon" />,
  },
];

//Team Leader Nav
const TeamLeader = [
  {
    component: CNavItem,
    name: "Dashboard",
    to: "/employeedetail",
    icon: <CIcon icon={cilSpeedometer} customClassName="nav-icon" />,
  },

  {
    component: CNavItem,
    name: "Attendance",
    to: "/employeeAttendance",
    icon: <CIcon icon={cilInstitution} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Apply Leave",
    to: "/employeeleave",
    icon: <CIcon icon={cilCalendar} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Assigned Document",
    to: "/employeeassigndocument",
    icon: <CIcon icon={cilClipboard} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "My Inventory",
    to: "/employeeassignInventory",
    icon: <CIcon icon={cilCog} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Add Today Task",
    to: "/dailytaskstatus",
    icon: <CIcon icon={cilPuzzle} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Daily Task Status",
    to: "/teamleaderManageTask",
    icon: <CIcon icon={cilExternalLink} customClassName="nav-icon" />,
  },
];
//hr nav
const hrNav = [
  {
    component: CNavItem,
    name: "Dashboard",
    to: "/hrdetail",
    icon: <CIcon icon={cilChart} customClassName="nav-icon" />,
  },
  {
    name: "Main Dashboard",
    component: CNavItem,
    to: "/hrmaindashboard",
    icon: <CIcon icon={cilSpeedometer} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "My Attendance",
    to: "/hrAttendance",
    icon: <CIcon icon={cilDrop} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Add Daily Task",
    to: "/hrdailytask",
    icon: <CIcon icon={cilCalendarCheck} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Apply Leave",
    to: "/hrapplyleavetable",
    icon: <CIcon icon={cilCalendar} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "My Inventory",
    to: "/hrmyinventory",
    icon: <CIcon icon={cilCog} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Department",
    to: "/hrdepartment",
    icon: <CIcon icon={cilSitemap} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Designation",
    to: "/hrdesignation",
    icon: <CIcon icon={cilBadge} customClassName="nav-icon" />,
  },

  {
    component: CNavItem,
    name: "Employees",
    to: "/hremployeeshow",
    icon: <CIcon icon={cilUser} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Manage Leave",
    to: "/hrapproveleave",
    icon: <CIcon icon={cilCalendarCheck} customClassName="nav-icon" />,
    // badge: {
    //   color: "danger",
    //   text: <LeaveNotification />,
    // },
  },

  {
    component: CNavItem,
    name: "Manage Daily Task",
    to: "/hrmanagedailytask",
    icon: <CIcon icon={cilCalendarCheck} customClassName="nav-icon" />,
  },

  {
    component: CNavItem,
    name: "Employees Attendance",
    to: "/hremployeeattendance",
    icon: <CIcon icon={cilChartLine} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Manage Message",
    to: "/hrmessagetable",
    icon: <CIcon icon={cilGift} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: "Logs",
    to: "/Hrlog",
    icon: <CIcon icon={cilCog} customClassName="nav-icon" />,
  },
  {
    component: CNavGroup,
    name: "Inventory",
    icon: <CIcon icon={cilPuzzle} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: "Inventory Category",
        to: "/hrcategory",
        icon: <CIcon icon={cilGraph} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: "Inventory",
        to: "/hrinventory",
        icon: <CIcon icon={cilHome} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: "Assign Inventory",
        to: "/hrassign_inventory",
        icon: <CIcon icon={cilUser} customClassName="nav-icon" />,
      },
    ],
  },

  {
    component: CNavGroup,
    name: "Stock Manager",
    icon: <CIcon icon={cilExternalLink} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: "List",
        to: "/hrgrocery_category",
        icon: <CIcon icon={cilGraph} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: "Category",
        to: "/hrstock_category",
        icon: <CIcon icon={cilUser} customClassName="nav-icon" />,
      },
    ],
  },
  {
    component: CNavItem,
    name: "Manage Document",
    to: "/hrmanageDocument",
    icon: <CIcon icon={cilClipboard} customClassName="nav-icon" />,
  },
  // expense
  {
    component: CNavGroup,
    name: "Expense Manager",
    icon: <CIcon icon={cilSpreadsheet} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: "List",
        to: "/hrexpensemanager",
        icon: <CIcon icon={cilHome} customClassName="nav-icon" />,
      },
      {
        component: CNavItem,
        name: "Expense Type",
        to: "/hrexpense_type",
        icon: <CIcon icon={cilGraph} customClassName="nav-icon" />,
      },
    ],
  },
];

const getNavigation = (role) => {
  switch (role) {
    case "Admin":
      return adminNav;
    case "Employee":
      return userNav;
    case "TeamLeader":
      return TeamLeader;
    case "Manager":
      return managerNav;
    case "HR":
      return hrNav;
    default:
      return [];
  }
};

export default getNavigation;
