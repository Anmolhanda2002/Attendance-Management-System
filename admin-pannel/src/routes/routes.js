import React from "react";
import "../scss/css/ADDDepartment&Designation.css";
import "../scss/css/button.css";
import "../scss/css/MultiForm.css";
import "../scss/css/HeaderDiv.css";
import "../scss/css/SingleForm.css";
import "../scss/css/table.css";
import { element } from "prop-types";

const Dashboard = React.lazy(
  () => import("../Pages/Admin/dashboard/Dashboard")
);
const Employees = React.lazy(() => import("../Pages/Employee/Employee"));
const Attendance = React.lazy(
  () => import("../Pages/Admin/Attendance/Attendance")
);
const Department = React.lazy(() => import("../Pages/Department/Deparatment"));
const Designation = React.lazy(
  () => import("../Pages/Designation/Designation")
);
const log = React.lazy(() => import("../Pages/Admin/Log/Table"));
const MessageTable = React.lazy(() => import("../Pages/ManageMessage/Table"));
const AdminInventory = React.lazy(
  () => import("../Pages/Inventory/InventoryTable")
);

const AdminAssignInvetory = React.lazy(
  () => import("../Pages/Inventory/Assign_Inventory")
);

const AdminCategoryTable = React.lazy(
  () => import("../Pages/Inventory/Category/Table")
);

const AdminAddInventory = React.lazy(
  () => import("../Pages/Inventory/AddInventory")
);
const GroceryList = React.lazy(() => import("../Pages/Stock/GroceryList"));

const AdminStockCategory = React.lazy(
  () => import("../Pages/Stock/StockCategory")
);

const AddUser = React.lazy(() => import("../Pages/Employee/AddEmployee"));
const Edituser = React.lazy(() => import("../Pages/Employee/EditEmployee"));

const DepartmentAdd = React.lazy(
  () => import("../Pages/Department/AddDepartmen")
);
const DesignationAdd = React.lazy(
  () => import("../Pages/Designation/AddDesignation")
);

const AdminAddAttendance = React.lazy(
  () => import("../Pages/Admin/Attendance/AddAttendance")
);

const EditAttendace = React.lazy(
  () => import("../Pages/Admin/Attendance/EditAttendance")
);

const editLeave = React.lazy(() => import("../Pages/ManageLeave/EditLeave"));
const AdminAddLeave = React.lazy(() => import("../Pages/ManageLeave/AddLeave"));
const AdminApproveLeave = React.lazy(
  () => import("../Pages/ManageLeave/Table")
);

const AddMessage = React.lazy(
  () => import("../Pages/ManageMessage/AddMessage")
);

const EditMessage = React.lazy(
  () => import("../Pages/ManageMessage/EditMessage")
);

const AdminAddCategory = React.lazy(
  () => import("../Pages/Inventory/Category/AddCategory")
);

const AdminUserInventory = React.lazy(
  () => import("../Pages/Inventory/Assign_Inventory")
);
// ---------------------------------------

const EditProfile = React.lazy(
  () => import("../Pages/ProfileEdit/ProfileEdit")
);
const ViewUser = React.lazy(() => import("../Pages/ViewUser/ViewUser"));

const AdminApproveLeaveNotification = React.lazy(
  () => import("../Pages/Notification/Admin/AdminNotification")
);

const EditInventory = React.lazy(
  () => import("../Pages/Inventory/EditInventory")
);

const AddGroceryInventory = React.lazy(
  () => import("../Pages/Stock/GroceryAddInventory")
);
const EditGroceryInventory = React.lazy(
  () => import("../Pages/Stock/GroceryEditInventory")
);

const AdminAddCategoryData = React.lazy(
  () => import("../Pages/Stock/StockAddCategory")
);

const AdminSetting = React.lazy(() => import("../components/Common/Setting"));

const AdminDocument = React.lazy(
  () => import("../Pages/ManageDocuement/TableDocument")
);

const AddDocument = React.lazy(
  () => import("../Pages/ManageDocuement/DocumentUpload")
);

const EditDocument = React.lazy(
  () => import("../Pages/ManageDocuement/DocumentEdit")
);

const AdminAssignInventory = React.lazy(
  () => import("../Pages/HrUser/AssignInventory/AssignInventory")
);
// expense
const ExpenseManager = React.lazy(
  () => import("../Pages/Expense/ExpenseManager")
);
const AddExpenseManager = React.lazy(
  () => import("../Pages/Expense/AddExpense")
);

const EditExpenseManager = React.lazy(
  () => import("../Pages/Expense/AddExpense")
);

const AdminExpenseType = React.lazy(
  () => import("../Pages/ExpenseType/ExpenseType")
);

const AddExpenseType = React.lazy(
  () => import("../Pages/ExpenseType/AddExpenseType")
);

const AdminManageDailyTask = React.lazy(
  () => import("../Pages/HrUser/ManageDailyTask/AdminManageDailyTask")
);

const AdminEditDailyTask = React.lazy(
  () => import("../Pages/HrUser/ManageDailyTask/AdminEditDailyTaskEdit")
);

const AdminLogs = React.lazy(() => import("../Pages/Admin/settings/Settings"));

const routes = [
  { path: "/viewuser/:id", name: "View User", element: ViewUser },
  { path: "/editmessage/:id", name: "Edit Message", element: EditMessage },
  { path: "/dashboard", name: "Dashboard", element: Dashboard },
  {
    path: "/editemployee/:id",
    name: "Edit Employee",
    element: Edituser,
    exact: true,
  },
  { path: "/addemployee", name: "Add Employee", element: AddUser, exact: true },
  { path: "/allemployee", name: "Employees", element: Employees, exact: true },
  { path: "/attendance", name: "Attendance", element: Attendance },
  { path: "/attendance/:id", name: "Attendance", element: Attendance },
  { path: "/adminlog", name: "Logs", element: log },
  { path: "/alldepartment", name: "Department", element: Department },
  { path: "/adddepartment", name: "Add Department", element: DepartmentAdd },
  { path: "/adddesignation", name: "Add Designation", element: DesignationAdd },
  { path: "/alldesignation", name: "Designation", element: Designation },

  //EditProfile   //TestEditUser
  { path: "/editprofile/:id", name: "Edit Profile", element: EditProfile },

  {
    path: "/editattendace/:id",
    name: "Edit Attendance",
    element: EditAttendace,
  },
  {
    path: "/adminapproveleave",
    name: "Manage Leave",
    element: AdminApproveLeave,
  },
  {
    path: "/adminapproveleavenotification",
    name: "Leave Notification",
    element: AdminApproveLeaveNotification,
  },
  { path: "/adminaddleave", name: "Add Leave", element: AdminAddLeave },
  {
    path: "/addadminattendance",
    name: "Add Attendance",
    element: AdminAddAttendance,
  },
  { path: "/adminaddmessage", name: "Add Message", element: AddMessage },
  { path: "/managemessage", name: " Manage Message", element: MessageTable },
  { path: "/geteditleave/:id", name: "Edit leave", element: editLeave },

  { path: "/inventory", name: "Inventory", element: AdminInventory },
  {
    path: "/category",
    name: "Inventory Category",
    element: AdminCategoryTable,
  },
  {
    path: "/assign_inventory",
    name: "Assign Inventory",
    element: AdminAssignInvetory,
  },
  {
    path: "/addinventory",
    name: "Add Inventory",
    element: AdminAddInventory,
  },
  { path: "/addcategory", name: "Add Category", element: AdminAddCategory },
  {
    path: "/userassigninventory",
    name: "User Inventory",
    element: AdminUserInventory,
  },

  {
    path: "/editinventory/:id",
    name: "Edit Inventory",
    element: EditInventory,
  },
  { path: "/grocery_category", name: "Stock List", element: GroceryList },
  {
    path: "/addgrocerycategory",
    name: "Add Stock Inventory",
    element: AddGroceryInventory,
  },
  {
    path: "/editgroceryinventory/:id",
    name: "Edit Stock Inventory",
    element: EditGroceryInventory,
  },
  {
    path: "/stock_category",
    name: "Stock Category",
    element: AdminStockCategory,
  },
  {
    path: "/addgrocerydata",
    name: "Add Stock Category",
    element: AdminAddCategoryData,
  },

  { path: "/adminsetting", name: "Settings", element: AdminSetting },
  { path: "/managedocument", name: "Manage Document", element: AdminDocument },
  { path: "/adddocument", name: "Add Document", element: AddDocument },
  { path: "/editdocument/:id", name: "Edit Document", element: EditDocument },
  {
    path: "/myadmininventory",
    name: "My Inventory",
    element: AdminAssignInventory,
  },
  {
    path: "/assign_inventory/:id",
    name: "Assign Inventory",
    element: AdminAssignInvetory,
  },

  {
    path: "/allemployees/:remote",
    name: "Employees",
    element: Employees,
  },
  { path: "/expensemanager", name: "Expense", element: ExpenseManager },
  {
    path: "/addexpense",
    name: "Add Expense",
    element: AddExpenseManager,
    exact: true,
  },
  {
    path: "/editexpense/:id",
    name: "Edit Expense",
    element: EditExpenseManager,
    exact: true,
  },
  { path: "/expense_type", name: "Expense Type", element: AdminExpenseType },
  {
    path: "/addexpensetype",
    name: "Add Expense Type",
    element: AddExpenseType,
  },
  {
    path: "/adminmanage_daily_task",
    name: "Manage Daily Task",
    element: AdminManageDailyTask,
  },
  {
    path: "/admineditdailytask/:id",
    name: "Edit Daily Task",
    element: AdminEditDailyTask,
  },
  {
    path: "/admin_settings",
    name: "Settings",
    element: AdminLogs,
  },
];

export default routes;
