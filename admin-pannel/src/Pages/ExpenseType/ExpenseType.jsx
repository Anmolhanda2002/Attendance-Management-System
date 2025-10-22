import { useState, useEffect } from "react";
import axiosInstance from "../../components/utils/AxiosIntance";
import { useNavigate } from "react-router-dom";
import { MdDelete, MdEdit } from "react-icons/md";

import getSwalTheme from "../../utils/Swaltheme";
import Spinner from "../../utils/Spinner";
import { ClipLoader } from "react-spinners";
import { useSelector } from "react-redux";
import useIsMobile from "../../scss/vendors/MobileSetting";
import "../../scss/css/table.css";
const ExpenseType = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const theme = useSelector((state) => state.theme);
  const Swal = getSwalTheme();
  const [expensetype, setExpenseType] = useState([]);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [pageSize, setPageSize] = useState(10);
  const [editingexpensetype, setEditingExpenseType] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [loading, setloading] = useState(true);
  const role = localStorage.getItem("role");
  const logip = useSelector((state) => state.ipAddress);
  const [tableLoading, settableLoading] = useState(false);
  const logid = localStorage.getItem("id");
  const [limit, setlimit] = useState(10);

  useEffect(() => {
    async function fetchexpensetypeData() {
      try {
        settableLoading(true);
        const response = await axiosInstance.get(
          "/admin/expense_type",
          {
            params: {
              search: search,
              page: currentPage,
              limit,
            },
          }
        );
        console.log(response.data);
        
        setExpenseType(response.data.data);
        setTotalPages(response.data.pagination.totalItems);
        setloading(false);
        settableLoading(false);
      } catch (error) {
        console.error("Error fetching expensetype data:", error);
      } finally {
        setloading(false);
        settableLoading(false);
      }
    }

    fetchexpensetypeData();
  }, [search, currentPage, pageSize, limit]);

  const handleSearch = (e) => {
    setSearch(e.target.value);
  };

  const handlePageChange = (newPage) => {
    if (newPage > 0 && newPage <= Math.ceil(totalPages / limit)) {
      setCurrentPage(newPage);
    }
  };
  const handleLimitChange = (newval) => {
    setlimit(newval);
  };
  const handleAddexpensetype = () => {
    if (role === "Admin") {
      navigate("/addexpensetype");
    } else {
      navigate("/hraddexpensetype");
    }
  };

  const handleDeleteexpensetype = async (id) => {
    
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "This will permanently delete the expense type. Do you want to continue?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
      reverseButtons: true,
    });

    if (result.isConfirmed) {
      try {
        await axiosInstance.delete(`/admin/deleteexpensetype/${id}`, {
          params: {
            logid,
            logip,
          },
        });
        console.log("test");
        
        setExpenseType(expensetype.filter((item) => item.id !== id));

        Swal.fire(
          "Deleted!",
          "The expensetype has been deleted successfully.",
          "success"
        );
      } catch (error) {
        console.error("Error deleting expensetype:", error);

        if (error.response && error.response.status === 400) {
          Swal.fire(
            "Cannot Delete!",
            error.response.data.message ||
              "This expensetype is being used in Stock Inventory.",
            "error"
          );
        } else {
          Swal.fire("Error!", "Failed to delete expensetype.", "error");
        }
      }
    }
  };

  const handleEditexpensetype = async (id) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Changing the expensetype name will affect all records using this expensetype due to foreign key relationships. Do you want to proceed?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, update it!",
      cancelButtonText: "Cancel",
      reverseButtons: true,
    });

    if (result.isConfirmed) {
      try {
        await axiosInstance.put(`/admin/editexpensetype/${id}`, {
          expense_type: editValue,
          logid,
          logip,
        });

        setExpenseType(
          expensetype.map((item) =>
            item.id === id ? { ...item, expense_type: editValue } : item
          )
        );

        setEditingExpenseType(null);
        Swal.fire(
          "Updated!",
          "Expense Type has been updated successfully.",
          "success"
        );
      } catch (error) {
        console.error("Error updating Expense Type:", error);
        Swal.fire("Error!", "Failed to update Expense Type.", "error");
      }
    }
  };

  const handleCancelEdit = () => {
    setEditingExpenseType(null);
    setEditValue("");
  };

  if (loading) {
    return (
      <>
        <Spinner />
      </>
    );
  }

  return (
    <div>
      {/* ===================================== */}
      <div className={theme === "dark" ? "dark-theme" : "light-theme"}>
        <div className="table-container">
          <div className="upperdiv">
            <div className="row gy-3 align-items-center ">
              <div className="col-12 col-md-4">
                <input
                  type="text"
                  placeholder="Search by Name..."
                  value={search}
                  onChange={handleSearch}
                  className="form-control"
                />
              </div>

              <div className="col-12 col-md-8">
                <div className="action-controls">
                  <button
                    className="btn btn-primary department-add-button"
                    onClick={handleAddexpensetype}
                    id="Commonbutton"
                  >
                    Add Expense Type
                  </button>
                </div>
              </div>
            </div>
          </div>
          {/* Desktop View */}
          {!isMobile && (
            <table className="modern-table" id="AddDepartementDesignation">
              <thead>
                <tr>
                  <th>#ID</th>
                  <th>Expense Type</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {tableLoading ? (
                  <tr>
                    <td colSpan="3" className="text-center">
                      <ClipLoader
                        color="#6360FF"
                        size={50}
                        speedMultiplier={1.2}
                      />
                    </td>
                  </tr>
                ) : expensetype.length > 0 ? (
                  expensetype.map((item) => (
                    <tr key={item.id}>
                      <td>#{item.id}</td>
                      <td>
                        {editingexpensetype === item.id ? (
                          <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                          />
                        ) : (
                          item.expense_type
                        )}
                      </td>
                      <td style={{ gap: "10px" }}>
                        {editingexpensetype === item.id ? (
                          <>
                            <button
                              onClick={() => handleEditexpensetype(item.id)}
                              className="EditSaveButton"
                            >
                              Save
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              className="EditCancelButton"
                              style={{ marginLeft: "10px" }}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <div>
                            <MdDelete
                              onClick={() => handleDeleteexpensetype(item.id)}
                              className="tableDeleteBackground"
                              style={{ color: "red" }}
                            />
                            <MdEdit
                              className="tableEditBackground"
                              style={{ color: "blue", marginLeft: "10px" }}
                              onClick={() => {
                                setEditingExpenseType(item.id);
                                setEditValue(item.expense_type);
                              }}
                            />
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3" className="text-center fw-bold fs-5">
                      No categories available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {/* Mobile View */}
          {isMobile && (
            <div className="card-container">
              {tableLoading ? (
                <div className="text-center" style={{ padding: "30px 0" }}>
                  <ClipLoader color="#6c63ff" size={50} speedMultiplier={1.2} />
                </div>
              ) : expensetype.length > 0 ? (
                expensetype.map((item) => (
                  <div className="card" key={item.id}>
                    <div className="card-header d-flex justify-content-between align-items-center">
                      <span>#{item.id}</span>
                      <div className="card-actions">
                        {editingexpensetype === item.id ? (
                          <>
                            <button onClick={() => handleEditexpensetype(item.id)}>
                              Save
                            </button>
                            <button onClick={handleCancelEdit}>Cancel</button>
                          </>
                        ) : (
                          <>
                            <MdDelete
                              onClick={() => handleDeleteexpensetype(item.id)}
                              className="tabledeleteBackground"
                            />
                            <MdEdit
                              className="tableEditBackground"
                              style={{ color: "blue", marginLeft: "10px" }}
                              onClick={() => {
                                setEditingExpenseType(item.id);
                                setEditValue(item.expense_type);
                              }}
                            />
                          </>
                        )}
                      </div>
                    </div>

                    <div className="card-content">
                      <p>
                        <strong>expensetype Name:</strong>{" "}
                        {editingexpensetype === item.id ? (
                          <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                          />
                        ) : (
                          item.expense_type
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
                  No categories available
                </div>
              )}
            </div>
          )}

          {/* Pagination */}
          <div className="table-footer">
            <div className="pagination-grid">
              <div className="pagination-left">
                <span className="pagination-label">Rows per page:</span>
                <select
                  value={limit}
                  onChange={(e) => handleLimitChange(Number(e.target.value))}
                >
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                  <option value={25}>25</option>
                </select>
              </div>
              <div className="pagination-center">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  style={{
                    background: currentPage === 1 ? "#ccc" : "#6360FF",
                    cursor: currentPage === 1 ? "not-allowed" : "pointer",
                    color: "#fff",
                    border: "none",
                    padding: "6px 12px",
                    borderRadius: "4px",
                  }}
                >
                  &lt;
                </button>
                <span className="pagination-info">
                  {totalPages == 0
                    ? `0-0 of 0`
                    : `${(currentPage - 1) * limit + 1}-
                  ${Math.min(currentPage * limit, totalPages)} of ${totalPages}`}
                </span>
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={
                    totalPages === 0 ||
                    currentPage === Math.ceil(totalPages / limit)
                  }
                  style={{
                    background:
                      totalPages === 0 ||
                      currentPage === Math.ceil(totalPages / limit)
                        ? "#ccc"
                        : "#6360FF",
                    cursor:
                      totalPages === 0 ||
                      currentPage === Math.ceil(totalPages / limit)
                        ? "not-allowed"
                        : "pointer",
                    color: "#fff",
                    border: "none",
                    padding: "6px 12px",
                    borderRadius: "4px",
                  }}
                >
                  &gt;
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =================================== */}
    </div>
  );
};

export default ExpenseType;
