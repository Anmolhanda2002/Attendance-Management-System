import React, { useState, useEffect } from "react";
import { MdDelete, MdEdit } from "react-icons/md";
import { useNavigate } from "react-router-dom";

import { ClipLoader } from "react-spinners";
import { useSelector } from "react-redux";

import {
  FcAlphabeticalSortingAz,
  FcAlphabeticalSortingZa,
} from "react-icons/fc";
import axiosInstance from "../../components/utils/AxiosIntance";
import Spinner from "../../utils/Spinner";
import getSwalTheme from "../../utils/Swaltheme";
import useIsMobile from "../../scss/vendors/MobileSetting";
import "../../scss/css/HeaderDiv.css";
import "../../scss/css/table.css";
import "../../scss/css/button.css";
import { capitalizeEachWord } from "../../components/Common/common";
const ExpenseManager = () => {
  const Swal = getSwalTheme();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const theme = useSelector((state) => state.theme);
  const logip = useSelector((state) => state.ipAddress);
  const logid = localStorage.getItem("id");
  const [expenses, setexpense] = useState([]);
  const [editingdesignation, setEditingdesignation] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortOrder, setSortOrder] = useState("desc");
  const [limit, setlimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [tableLoading, settableLoading] = useState(false);
  const Role = localStorage.getItem("role");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    fetchexpense();
  }, [page, searchTerm, sortOrder, limit, startDate, endDate]);

  const fetchexpense = async () => {
    try {
      settableLoading(true);
      const result = await axiosInstance.get(`/admin/getexpenses`, {
        params: {
          page,
          limit,
          search: searchTerm,
          sortOrder,
          startDate,
          endDate,
        },
      });

      setexpense(result.data.result);
      setTotal(result.data.total);
      setLoading(false);
      settableLoading(false);
    } catch (error) {
      console.error("Error fetching Expense:", error);
    } finally {
      setLoading(false);
      settableLoading(false);
    }
  };

  const handleLimitChange = (newlimit) => {
    setlimit(newlimit);
  };
  const deleteexpense = async (id) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "To Delete this Expense",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      try {
        await axiosInstance.delete(`/admin/deleteexpense/${id}`, {
          params: { logid, logip },
        });
        fetchexpense();
        Swal.fire("Deleted!", "Your Expense has been deleted.", "success");
      } catch (error) {
        console.error("Error deleting Expense:", error);
        Swal.fire(
          "Error!",
          error.response?.data?.message ||
            "There was a problem deleting the Expense.",
          "error"
        );
      }
    }
  };

  const editexpense = async (id) => {
    if (Role === "Admin") {
      navigate(`/editexpense/${id}`);
    } else if (Role === "HR") {
      navigate(`/hreditexpense/${id}`);
    }
  };
  const handleSortToggle = () => {
    setSortOrder((prevOrder) => (prevOrder === "asc" ? "desc" : "asc"));
  };

  const handlePageChange = (newPage) => {
    if (newPage > 0 && newPage <= Math.ceil(total / limit)) {
      setPage(newPage);
    }
  };
  const handleStartDateChange = (e) => {
    setStartDate(e.target.value);
    setPage(1);
  };

  const handleEndDateChange = (e) => {
    setEndDate(e.target.value);
    setPage(1);
  };

  const handledowloademployee = async () => {
    try {
      const response = await axiosInstance.get(`/admin/expenselistdonwload`, {
        params: { logid, logip },
        responseType: "blob",
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "ExpenseList.csv");
      document.body.appendChild(link);
      link.click();
      link.remove();

      Swal.fire({
        icon: "success",
        title: "Download Successful!",
        text: "Your Expense file has been downloaded.",
        showConfirmButton: false,
        timer: 2000,
      });
    } catch (error) {
      console.error(error);

      Swal.fire({
        icon: "error",
        title: "Download Failed!",
        text: "There was an error downloading the file.",
        confirmButtonText: "Try Again",
      });
    }
  };

  const handleaddexpenses = () => {
    console.log(Role);
    if (Role == "Admin") {
      navigate("/addexpense");
    } else if (Role == "HR") {
      navigate("/hraddexpense");
    }
  };
  if (loading) {
    return (
      <>
        <Spinner />
      </>
    );
  }

  return (
    <>
      {/* table start */}

      {loading ? (
        <p>Loading...</p>
      ) : (
        <>
          <div className={theme === "dark" ? "dark-theme" : "light-theme"}>
            <div className="table-container">
              <div className="upperdiv">
                <div className="row gy-3 align-items-center ">
                  <div className="col-12 col-md-4">
                    <input
                      type="text"
                      placeholder="Search Expenses by Expense Type"
                      value={searchTerm}
                      style={{ width: "100%" }}
                      className="form-control"
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <div className="col-12 col-md-2">
                    <input
                      type="date"
                      placeholder="Start Date"
                      value={startDate}
                      onChange={handleStartDateChange}
                      className=" form-control"
                    />
                  </div>
                  <div className="col-12 col-md-2">
                    <input
                      type="date"
                      placeholder="End Date"
                      value={endDate}
                      onChange={handleEndDateChange}
                      className="form-control"
                    />
                  </div>
                  <div className="col-12 col-md-2">
                    <button
                      type="button"
                      id="Commonbutton"
                      onClick={handledowloademployee}
                      style={{ padding: "10px 12px", width: "100%" }}
                    >
                      Download CSV
                    </button>
                  </div>
                  <div className="col-12 col-md-2">
                    <div className="action-controls">
                      <button
                        onClick={handleaddexpenses}
                        id="Commonbutton"
                        style={{ padding: "10px 12px", width: "100%" }}
                      >
                        Add Expense
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              {!isMobile && (
                <table className="modern-table" id="AddEpense">
                  <thead>
                    <tr>
                      <th>
                        #Id{" "}
                        <span onClick={handleSortToggle}>
                          {sortOrder === "asc" ? (
                            <FcAlphabeticalSortingAz />
                          ) : (
                            <FcAlphabeticalSortingZa />
                          )}
                        </span>
                      </th>
                      <th>Date</th>
                      <th>
                        Expense Type
                        <span onClick={handleSortToggle}>
                          {sortOrder === "asc" ? (
                            <FcAlphabeticalSortingAz />
                          ) : (
                            <FcAlphabeticalSortingZa />
                          )}
                        </span>
                      </th>
                      <th>Vendor Name</th>
                      <th>Payment Method</th>
                      <th>Amount</th>
                      <th>
                        Department
                        <span onClick={handleSortToggle}>
                          {sortOrder === "asc" ? (
                            <FcAlphabeticalSortingAz />
                          ) : (
                            <FcAlphabeticalSortingZa />
                          )}
                        </span>
                      </th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tableLoading ? (
                      <tr>
                        <td colSpan="12" className="text-center">
                          <ClipLoader
                            color="#5856d6"
                            size={50}
                            speedMultiplier={1.2}
                          />
                        </td>
                      </tr>
                    ) : expenses.length > 0 ? (
                      expenses.map((expense, index) => (
                        <tr key={expense.expense_id}>
                          <td
                            className="viewexpensebyfield"
                            onClick={() =>
                              handleviewexpense(expense.expense_id)
                            }
                          >
                            #{expense.expense_id}
                          </td>
                          <td>{expense.date}</td>
                          {/* <td
                            className="viewexpensebyfield"
                            onClick={() => handleviewexpense(expense.expense_id)}
                          >
                            {expense.first_name}{" "}
                            {expense.last_name}
                          </td> */}
                          <td>
                            {capitalizeEachWord(
                              expense.expense_type.expense_type
                            )}
                          </td>
                          <td>{expense.vendor_name}</td>
                          <td>{capitalizeEachWord(expense.payment_method)}</td>
                          <td>{expense.amount}</td>
                          <td>
                            {capitalizeEachWord(
                              expense.department.department_name
                            )}
                          </td>
                          <td>
                            {expense.status === "paid" ? (
                              <span className="badge bg-success">Paid</span>
                            ) : (
                              <span className="badge bg-warning text-dark">
                                Unpaid
                              </span>
                            )}
                          </td>
                          {/* <td>
                            {expense.last_login === null
                              ? ""
                              : new Date(expense.last_login).toLocaleString()}
                          </td> */}
                          {/* <td>
                            {expense.status === "1" ? (
                              <div>
                                <span className="badge text-bg-success text-light">
                                  Active
                                </span>
                              </div>
                            ) : (
                              <div>
                                <span className="badge text-bg-danger text-light">
                                  InActive
                                </span>
                              </div>
                            )}
                          </td> */}
                          <td className="actionButton">
                            <MdDelete
                              className="tableDeleteBackground"
                              onClick={() => deleteexpense(expense.expense_id)}
                              style={{
                                cursor: "pointer",
                                color: "red",
                                marginRight: "5px",
                              }}
                            />
                            <MdEdit
                              className="tableEditBackground"
                              onClick={() => editexpense(expense.expense_id)}
                              style={{ cursor: "pointer", color: "blue" }}
                            />
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan="12"
                          className="text-center"
                          style={{ fontWeight: "bold", fontSize: "large" }}
                        >
                          No expenses found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}

              {/* Cards for smaller screens */}
             {isMobile && (
  <div className="card-container">
    {tableLoading ? (
      <div className="text-center" style={{ padding: "30px 0" }}>
        <ClipLoader
          color="#5856d6"
          size={50}
          speedMultiplier={1.2}
        />
      </div>
    ) : expenses.length > 0 ? (
      expenses.map((expense, index) => (
        <div className="card mb-3" key={expense.expense_id}>
          <div className="card-header d-flex justify-content-between align-items-center">
            <div>
              <strong>#{index + 1}</strong>
            </div>
            <div className="card-actions">
              <MdDelete
                className="tableDeleteBackground"
                onClick={() => deleteexpense(expense.expense_id)}
                style={{
                  cursor: "pointer",
                  color: "red",
                  marginRight: "5px",
                }}
              />
              <MdEdit
                className="tableEditBackground"
                onClick={() => editexpense(expense.expense_id)}
                style={{ cursor: "pointer", color: "blue" }}
              />
            </div>
          </div>

          <div className="card-content p-2">
            <p><strong>Date:</strong> {expense.date}</p>
            <p>
              <strong>Expense Type:</strong>{" "}
              {capitalizeEachWord(expense.expense_type.expense_type)}
            </p>
            <p><strong>Vendor Name:</strong> {expense.vendor_name}</p>
            <p>
              <strong>Payment Method:</strong>{" "}
              {capitalizeEachWord(expense.payment_method)}
            </p>
            <p><strong>Amount:</strong> {expense.amount}</p>
            <p>
              <strong>Department:</strong>{" "}
              {capitalizeEachWord(expense.department.department_name)}
            </p>
            <p>
              <strong>Status:</strong>{" "}
              {expense.status === "paid" ? (
                <span className="badge bg-success">Paid</span>
              ) : (
                <span className="badge bg-warning text-dark">Unpaid</span>
              )}
            </p>
          </div>
        </div>
      ))
    ) : (
      <div
        className="text-center"
        style={{
          padding: "30px 0",
          fontWeight: "bold",
          fontSize: "large",
        }}
      >
        No Expenses found
      </div>
    )}
  </div>
)}


              <div className="table-footer">
                <div className="pagination-grid">
                  <div className="pagination-left">
                    <span className="pagination-label">Rows per page:</span>
                    <select
                      value={limit}
                      onChange={(e) =>
                        handleLimitChange(Number(e.target.value))
                      }
                    >
                      <option value={10}>10</option>
                      <option value={15}>15</option>
                      <option value={25}>25</option>
                    </select>
                  </div>
                  <div className="pagination-center">
                    <button
                      className="paginationButton"
                      onClick={() => handlePageChange(page - 1)}
                      disabled={page === 1}
                    >
                      &lt;
                    </button>
                    <span className="pagination-info">
                      {total == 0
                        ? `0-0 of 0`
                        : `${(page - 1) * limit + 1}-${Math.min(page * limit, total)}${" "}
                      of ${total}`}
                    </span>
                    <button
                      className="paginationButton"
                      onClick={() => handlePageChange(page + 1)}
                      disabled={total == 0 || page === Math.ceil(total / limit)}
                    >
                      &gt;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default ExpenseManager;
