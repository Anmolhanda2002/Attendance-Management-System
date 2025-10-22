import React, { useState, useEffect } from "react";
import axios from "axios";
import getSwalTheme from "../../utils/Swaltheme";
import { useSelector } from "react-redux";
import "../../scss/css/ADDDepartment&Designation.css";
import "../../scss/css/button.css";
import { useNavigate, useParams } from "react-router-dom";
import axiosInstance from "../../components/utils/AxiosIntance";
import Spinner from "../../utils/Spinner";
import { motion } from "framer-motion";
import { capitalizeEachWord } from "../../components/Common/common";
import DragDropFileUpload from "../../components/DropDown";

const AddExpense = () => {
  const Swal = getSwalTheme();
  const [loading, setloading] = useState(false);
  const { id } = useParams() || {};

  const logip = useSelector((state) => state.ipAddress);
  const logid = localStorage.getItem("id");
  const [newDepartment, setNewDepartment] = useState([]);
  const theme = useSelector((state) => state.theme);
  const navigate = useNavigate();
  const Role = localStorage.getItem("role");
  const [expenseType, setExpenseType] = useState([]);

  useEffect(() => {
    document.body.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const [form, setform] = useState({
    date: new Date().toISOString().split("T")[0],
    expense_type_id: "",
    description: "",
    amount: "",
    payment_method: "",
    department_id: "",
    status: "",
    notes: "",
    attachments: "",
    vendor_name: "",
  });
  useEffect(() => {
    const fetchexpensetype = async () => {
      try {
        const result = await axiosInstance.get("/admin/expense_type");
        setExpenseType(result.data.data);
      } catch (error) {
        console.log(error);
      }
    };
    const fetchdepartment = async () => {
      try {
        const result = await axiosInstance.get("/admin/getdeparmentdetail");
        setNewDepartment(result.data.departments);
      } catch (error) {
        console.log(error);
      }
    };
    fetchexpensetype();
    fetchdepartment();
  }, []);

  useEffect(() => {
    const fetchExpense = async () => {
      if (!id) return;

      try {
        const { data } = await axiosInstance.get(`/admin/getexpense/${id}`);
        const expense = data.data;

        setform({
          date: expense.date,
          expense_type_id: expense.expense_type_id,
          description: expense.description || "",
          amount: expense.amount,
          payment_method: expense.payment_method,
          department_id: expense.department_id,
          status: expense.status,
          notes: expense.notes || "",
          attachments: expense.attachments || "",
          vendor_name: expense.vendor_name || "",
        });
      } catch (error) {
        console.error("Error fetching expense:", error);
      }
    };

    fetchExpense();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setform((prev) => ({
      ...prev,
      [name]: value,
    }));
  };


const handleFileSelect = (selectedFile) => {
  const allowedMimeTypes = [
    "application/pdf",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/csv",
    "image/png",
    "image/jpeg",
    "image/gif",
    "image/webp",
  ];

  const allowedExtensions = [
    "pdf",
    "xls",
    "xlsx",
    "csv",
    "png",
    "jpg",
    "jpeg",
    "gif",
    "webp",
  ];

  let isValid = false;

  if (allowedMimeTypes.includes(selectedFile.type)) {
    isValid = true;
  } else {
    const extension = selectedFile.name.split('.').pop().toLowerCase();
    if (allowedExtensions.includes(extension)) {
      isValid = true;
    }
  }

  if (!isValid) {
    Swal.fire({
      icon: 'error',
      title: 'Invalid File Type',
      text: 'Only PDF, Excel, CSV, and image files are allowed.',
    });

    // Clear the file from state so it won't show in UI
    setform((prev) => ({
      ...prev,
      attachments: null,
    }));

    return;
  }

  // Valid file, set it in state
  setform((prev) => ({
    ...prev,
    attachments: selectedFile,
  }));
};


  const payment_method = [
    { value: "cash", label: "Cash" },
    { value: "credit card", label: "Credit Card" },
    { value: "bank transfer", label: "Bank Transfer" },
    { value: "other", label: "Other" },
  ];
  const status = [
    { value: "unpaid", label: "Unpaid" },
    { value: "paid", label: "Paid" },
  ];

  const [errors, setErrors] = useState([]);
  const [departments, setDepartments] = useState([]);
  // const { id } = useParams();

  const handleAddExpense = async (e) => {
    e.preventDefault();

    const {
      date,
      expense_type_id,
      description,
      amount,
      payment_method,
      department_id,
      status,
      notes,
      attachments,
      vendor_name,
    } = form;

    if (!expense_type_id || !amount || !payment_method || !department_id) {
      Swal.fire({
        icon: "error",
        title: "Required Fields Missing",
        text: "Please fill all mandatory fields: Expense Type, Amount, Payment Method, and Department.",
        confirmButtonText: "OK",
      });
      return;
    }

    if (isNaN(amount) || Number(amount) <= 0) {
      Swal.fire({
        icon: "error",
        title: "Invalid Amount",
        text: "Please enter a valid numeric amount greater than 0.",
        confirmButtonText: "OK",
      });
      return;
    }

    try {
      const formData = new FormData();
      formData.append("date", date);
      formData.append("expense_type_id", expense_type_id);
      formData.append("description", description);
      formData.append("amount", amount);
      formData.append("payment_method", payment_method);
      formData.append("department_id", department_id);
      formData.append("status", status);
      formData.append("notes", notes);
      formData.append("vendor_name", vendor_name);
      if (attachments) {
        formData.append("attachments", attachments);
      }
      if (id) {
        const response = await axiosInstance.put(
          `/admin/editexpense/${id}`,
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        );
        Swal.fire({
          icon: "success",
          title: id ? "Expense Updated!" : "Expense Added!",
          text: response.data.message || "Expense submitted successfully.",
          confirmButtonText: "OK",
        });
      } else {
        const response = await axiosInstance.post(
          "/admin/addexpense",
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        );
        Swal.fire({
          icon: "success",
          title: id ? "Expense Updated!" : "Expense Added!",
          text: response.data.message || "Expense submitted successfully.",
          confirmButtonText: "OK",
        });
      }

      setform({
        date: new Date().toISOString().split("T")[0],
        expense_type_id: "",
        description: "",
        amount: "",
        payment_method: "",
        department_id: "",
        status: "",
        notes: "",
        attachments: "",
        vendor_name: "",
      });

      // Navigate if needed
      setTimeout(() => {
        if (Role === "Admin") {
          navigate("/expensemanager");
        } else {
          navigate("/hrexpensemanager");
        }
      }, 1000);
    } catch (error) {
      console.error("Error submitting expense:", error);
      Swal.fire({
        icon: "error",
        title: "Submission Failed",
        text:
          error?.response?.data?.message ||
          "Something went wrong while submitting the expense.",
        confirmButtonText: "Try Again",
      });
    }
  };

  if (loading) {
    return <Spinner />;
  }

  return (
    <div className={theme === "dark" ? "dark-theme" : "light-theme"}>
      <div className="form-wrapper">
        {/* <h2 className="mb-4 text-center">{id ? 'Edit Expense' : 'Create Expense'}</h2> */}
        <h1 className="form-title">{id ? "Edit Expense" : "Add Expense"}</h1>

        <form className="user-form" onSubmit={handleAddExpense}>
          <div className="row">
            <div className="col">
              <label>
                Date
                <sup style={{ color: "red", marginLeft: "5px" }}>*</sup>
              </label>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                required
              />
            </div>
            <div className="col">
              <label>
                Expense Type
                <sup style={{ color: "red", marginLeft: "5px" }}>*</sup>
              </label>
              <select
                name="expense_type_id"
                className="form-select"
                value={form.expense_type_id}
                onChange={handleChange}
                required
              >
                <option value="">Select Expense Type</option>
                {expenseType.map((value) => (
                  <option key={value.id} value={value.id}>
                    {capitalizeEachWord(value.expense_type)}
                  </option>
                ))}
              </select>
            </div>
            <div className="col">
              <label>
                Vendor Name
                <sup style={{ color: "red", marginLeft: "5px" }}>*</sup>
              </label>
              <input
                type="text"
                name="vendor_name"
                value={form.vendor_name}
                onChange={handleChange}
                required
                placeholder="Enter Vendor Name"
              />
            </div>
          </div>
          <div className="row">
            <div className="col">
              <label>Description</label>
              <textarea
                type="text"
                name="description"
                className="form-control"
                value={form.description}
                onChange={handleChange}
                placeholder="Description"
              />
            </div>
            <div className="col">
              <label>
                Amount
                <sup style={{ color: "red", marginLeft: "5px" }}>*</sup>
              </label>
              <input
                type="number"
                name="amount"
                className="form-control"
                value={form.amount}
                onChange={handleChange}
                placeholder="Amount"
                required
              />
              {errors && <small className="text-danger">{errors}</small>}
            </div>
          </div>

          <div className="row">
            <div className="col">
              <label>
                Payment Method
                <sup style={{ color: "red", marginLeft: "5px" }}>*</sup>
              </label>
              <select
                name="payment_method"
                className="form-select"
                value={form.payment_method}
                onChange={handleChange}
                required
              >
                <option value="">Select Payment Method</option>
                {payment_method.map((value) => (
                  <option key={value.value} value={value.value}>
                    {value.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="col">
              <label>
                Department
                <sup style={{ color: "red", marginLeft: "5px" }}>*</sup>
              </label>
              <select
                name="department_id"
                className="form-select"
                value={form.department_id}
                onChange={handleChange}
                required
              >
                <option value="">Select Department</option>

                {newDepartment.map((depart) => (
                  <option key={depart.id} value={depart.id}>
                    {capitalizeEachWord(depart.department_name)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="row">
            <div className="col">
              <label>
                Status
                <sup style={{ color: "red", marginLeft: "5px" }}>*</sup>
              </label>
              <select
                name="status"
                className="form-select"
                value={form.status}
                onChange={handleChange}
                required
              >
                <option value="">Select Status</option>
                {status.map((value) => (
                  <option key={value.value} value={value.value}>
                    {value.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="col">
              <label>Notes</label>
              <textarea
                name="notes"
                className="form-control"
                value={form.notes}
                onChange={handleChange}
                placeholder="Notes"
                rows="3"
              ></textarea>
            </div>
          </div>
          <div className="row">
            <div className="col-md-12 form-group">
              <label htmlFor="file">Upload Files:</label>
              <DragDropFileUpload
                onFileSelect={handleFileSelect}
                file={form.attachments}
              />
            </div>
          </div>
          <div className="text-center">
            <button
              type="submit"
              className="btn btn-primary px-5"
              id="Commonbutton"
            >
              {id ? "Update" : "Submit"}
            </button>
          </div>
        </form>
        {/* <div className="button-container">
          {currentStep > 0 && (
            <button
              type="button"
              onClick={() => setCurrentStep(currentStep - 1)}
              id="Commonbutton"
            >
              Back
            </button>
          )}

          {currentStep === 5 ? (
            <button onClick={handleSubmit} id="Commonbutton">
              Add Employee
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCurrentStepChange}
              id="Commonbutton"
            >
              Next
            </button>
          )}
        </div> */}
      </div>
    </div>
  );
};

export default AddExpense;
