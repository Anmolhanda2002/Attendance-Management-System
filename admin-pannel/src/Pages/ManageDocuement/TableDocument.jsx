import React, { useEffect, useState } from "react";
import axiosInstance from "../../components/utils/AxiosIntance";
import { MdDelete, MdEdit, MdHelp } from "react-icons/md";
import { IoMdDownload } from "react-icons/io";
import { FaEye } from "react-icons/fa";
import getSwalTheme from "../../utils/Swaltheme";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import Spinner from "../../utils/Spinner";
import { ClipLoader } from "react-spinners";
import useIsMobile from "../../scss/vendors/MobileSetting";

import axios from "axios";
import { set } from "lodash";
const DocumentUploadTable = () => {
  const theme = useSelector((state) => state.theme);
  const Swal = getSwalTheme();
  const isMobile = useIsMobile();
  const [limit, setlimit] = useState(10);
  const logid = localStorage.getItem("id");
  const Role = localStorage.getItem("role");
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setpage] = useState(1);

  const [messagesPerPage] = useState(10);
  const [total, settotal] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [tableLoading, settableloading] = useState(false);
  const logip = useSelector((state) => state.ipAddress);
  const [totalRecords, setTotalRecords] = useState(0);
  //   this page variable is used to store the current page number
  const [documents, setDocument] = useState([]);
  const [users, setUsers] = useState([]);
  const fetchMessages = async () => {
    try {
      settableloading(true);
      const response = await axiosInstance.get("/document/documenttable", {
        params: {
          search: searchTerm,
          startDate,
          endDate,
          status: statusFilter,
          page,
          limit,
        },
      });

      const { data, count, totalPages, currentPage } = response.data;

      setDocument(data || []);
      setTotalRecords(count || 0);
      settotal(totalPages || 0);
      setpage(currentPage || 1);
    } catch (error) {
      console.error("Error fetching messages:", error);
    } finally {
      setLoading(false);
      settableloading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, [searchTerm, startDate, endDate, statusFilter, page, limit]);

  const fetchDocument = async (id) => {
    try {
      const response = await axios.get(
        `${import.meta.env.REACT_APP_BASE_URL}/document/documenttablefileview/${id}`
      );

      const filePath = response.data.data.filePath;
      const pdfUrl = `${import.meta.env.REACT_APP_BASE_URL}/${filePath}`;
      window.open(pdfUrl, "_blank");
    } catch (error) {
      console.error("Error fetching document:", error);
    }
  };

  const handleEdit = (id) => {
    if (Role == "Admin") {
      navigate(`/editdocument/${id}`);
    } else if (Role == "HR") {
      navigate(`/hr/editdocument/${id}`);
    }
  };

  const handleShowAllUsers = (users) => {
    const userList = users
      .map((user, index) => {
        const fullName = [user.first_name, user.middle_name, user.last_name]
          .filter(Boolean)
          .join(" ");
        return `
        <div style="margin-bottom: 8px;">
          <strong>${index + 1}. ${fullName}</strong><br>
          <span style="font-size: 0.9em;">${user.emp_id} (${user.email})</span>
        </div>
      `;
      })
      .join("");

    Swal.fire({
      title: "Assigned Users",
      html: `<div style="text-align: left;">${userList}</div>`,
      icon: "info",
      confirmButtonText: "Close",
      padding: "1em",
    });
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Delete this record!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, delete it!",
    });

    if (result.isConfirmed) {
      try {
        await axiosInstance.delete(`/document/documenttablefileview/${id}`, {
          params: { logid, logip },
        });
        Swal.fire("Deleted!", "Your message has been deleted.", "success");

        fetchMessages();
      } catch (error) {
        Swal.fire(
          "Error!",
          "There was an error deleting the message.",
          "error"
        );
      }
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > total) return;
    setpage(newPage);
  };

  const handleUserClick = (userList) => {
    if (userList.includes("All")) {
      Swal.fire("Users", "All", "info");
    } else {
      Swal.fire({
        title: "Users",
        text: userList.join(", "),
        icon: "info",
        confirmButtonText: "Close",
      });
    }
  };

  const handleViewClick = (viewList) => {
    if (viewList.includes("All")) {
      Swal.fire("View Users", "All", "info");
    } else {
      Swal.fire({
        title: "View Users",
        text: viewList.join(", "),
        icon: "info",
        confirmButtonText: "Close",
      });
    }
  };

  const handleDesction = (description) => {
    Swal.fire({
      title: "Description",
      text: description, // Pass the description string directly
      icon: "info",
      confirmButtonText: "Close",
    });
  };

  const formatList = (list) => {
    if (!Array.isArray(list)) return String(list ?? ""); // fallback for null, undefined
    return list.join(", ");
  };

  const truncateList = (list, maxLength = 1) => {
    if (!Array.isArray(list)) return formatList(list); // fallback case
    const truncated = list.length > maxLength ? list.slice(0, maxLength) : list;
    return formatList(truncated) + (list.length > maxLength ? " ..." : "");
  };

  if (loading) {
    return <Spinner />;
  }

  const handleDownload = async (id) => {
    try {
      const response = await axiosInstance.get(`/document/download/${id}`, {
        responseType: "blob",
        params: { logid, logip },
      });

      const contentDisposition = response.headers["content-disposition"];
      let filename = `document_${id}`;

      // Extract filename from "content-disposition" if provided
      if (contentDisposition && contentDisposition.includes("filename=")) {
        filename = contentDisposition
          .split("filename=")[1]
          .replace(/['"]/g, "")
          .trim();
      } else {
        // Fallback: try to guess extension from content type
        const mime = response.headers["content-type"];
        const extension = mime?.split("/")[1] || "file";
        filename = `${filename}.${extension}`;
      }

      const file = new Blob([response.data], {
        type: response.headers["content-type"],
      });

      const url = window.URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading document:", error);
    }
  };

  const handleAddMessage = () => {
    if (Role == "Admin") {
      navigate("/adddocument");
    } else if (Role == "HR") {
      navigate("/hraddDocument");
    }
  };

  const handleLimitChange = (newval) => {
    setlimit(newval);
  };
  return (
    <>
      {/* ========================================== */}
      <div className={theme === "dark" ? "dark-theme" : "light-theme"}>
        <div className="table-container">
          <div className="upperdiv">
            <div className="row gy-3 align-items-center ">
              <div className="col-12 col-md-4">
                <input
                  type="text"
                  placeholder="Search by Title or Employee ID"
                  style={{ width: "100%" }}
                  value={searchTerm}
                  className="form-control"
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="col-12 col-md-8">
                <div className="row g-2 justify-content-end">
                  <div className="col-auto">
                    <button
                      type="button"
                      className="btn btn-primary"
                      id="Commonbutton"
                      onClick={handleAddMessage}
                    >
                      Upload Document
                    </button>
                  </div>
                </div>
              </div>
              <div></div>
            </div>
          </div>
          {!isMobile && (
            <table className="modern-table">
              <thead>
                <tr>
                  <th>#id</th>
                  <th>Title</th>
                  <th>Files</th>
                  <th>Assigned Users</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {tableLoading ? (
                  <tr>
                    <td colSpan="9" className="text-center">
                      <ClipLoader
                        color="#5856d6"
                        size={50}
                        speedMultiplier={1.2}
                      />
                    </td>
                  </tr>
                ) : documents.length > 0 ? (
                  documents.map((document) => (
                    <tr key={document.id}>
                      <td>#{document.id}</td>
                      <td>{document.title}</td>

                      <td>
                        <FaEye
                          onClick={() => fetchDocument(document.id)}
                          style={{ cursor: "pointer" }}
                        />
                      </td>

                      <td>
                        {document.users.slice(0, 2).map((user, index) => (
                          <span
                            key={user.id}
                            className="badge bg-secondary me-1"
                          >
                            {user.emp_id}
                            {index === 0 && document.users.length > 1
                              ? ","
                              : ""}
                          </span>
                        ))}

                        {document.users.length > 2 && (
                          <FaEye
                            style={{ cursor: "pointer" }}
                            onClick={() => handleShowAllUsers(document.users)}
                          />
                        )}
                      </td>

                      <td className="actionButton">
                        <MdDelete
                          className="tableDeleteBackground"
                          onClick={() => handleDelete(document.id)}
                          style={{
                            color: "red",
                            cursor: "pointer",
                            marginRight: "5px",
                          }}
                        />
                        <MdEdit
                          className="tableEditBackground"
                          onClick={() => handleEdit(document.id)}
                          style={{ color: "blue", cursor: "pointer" }}
                        />
                        <IoMdDownload
                          className="tableDownloadBackground"
                          onClick={() => handleDownload(document.id)}
                          style={{
                            color: "grey",
                            cursor: "pointer",
                            width: "20px",
                            height: "17px",
                          }}
                        />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="9"
                      className="text-center"
                      style={{ fontWeight: "bold", fontSize: "large" }}
                    >
                      No Document found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {isMobile && (
            <div className="card-container">
              {tableLoading ? (
                <div className="text-center" style={{ padding: "30px 0" }}>
                  <ClipLoader color="#5856d6" size={50} speedMultiplier={1.2} />
                </div>
              ) : documents.length > 0 ? (
                documents.map((message) => (
                  <div className="card" key={message.id}>
                    <div className="card-header d-flex justify-content-between align-items-center">
                      <div>
                        <input type="checkbox" />
                        <span className="ms-2">#{message.id}</span>
                      </div>
                      <div className="card-actions">
                        <MdDelete
                          className="EditDeleteBackground"
                          onClick={() => handleDelete(message.id)}
                          style={{
                            cursor: "pointer",
                            color: "red",
                            marginRight: "5px",
                          }}
                        />
                        <MdEdit
                          className="EditDeleteBackground"
                          onClick={() => handleEdit(message.id)}
                          style={{ cursor: "pointer", color: "blue" }}
                        />
                      </div>
                    </div>

                    <div className="card-content">
                      <p>
                        <strong>Title:</strong> {message.title}
                      </p>

                      <p>
                        <strong>File</strong>{" "}
                        <FaEye
                          onClick={() => fetchDocument(message.id)}
                          style={{ cursor: "pointer" }}
                        />
                      </p>
                      <p>
                        <strong>Assign User</strong>{" "}
                        {truncateList(message.user)}
                        {message.users.slice(0, 2).map((user, index) => (
                          <span
                            key={user.id}
                            className="badge bg-secondary me-1"
                          >
                            {user.emp_id}
                            {index === 0 && message.users.length > 1 ? "," : ""}
                          </span>
                        ))}
                        {message.users.length > 2 && (
                          <span
                            className="badge bg-info"
                            style={{ cursor: "pointer" }}
                            onClick={() => handleShowAllUsers(message.users)}
                          >
                            ?
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="card-footer">
                      <span
                        className={`badge ${
                          message.status === "1" ? "bg-success" : "bg-danger"
                        } text-light`}
                      >
                        {message.status === "1" ? "Active" : "Inactive"}
                      </span>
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
                  No Document found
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
                  onChange={(e) => handleLimitChange(Number(e.target.value))}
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
                  {totalRecords === 0
                    ? `0-0 of 0`
                    : `${(page - 1) * limit + 1}-${Math.min(
                        page * limit,
                        totalRecords
                      )} of ${totalRecords}`}
                </span>
                <button
                  className="paginationButton"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page === total || total === 0}
                >
                  &gt;
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default DocumentUploadTable;
