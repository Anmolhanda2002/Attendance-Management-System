import React, { useState, useRef } from "react";
import Swal from "sweetalert2";

const DragDropFileUpload = ({ onFileSelect, file, inputId, showPreview = true }) => {
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef();

  const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/gif",
    "text/csv",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];

  const handleFile = (selectedFile) => {
    if (!allowedTypes.includes(selectedFile.type)) {
      Swal.fire({
        icon: "error",
        title: "Invalid File Type",
        text: "Only PDF, images, CSV, Excel, and Word files are allowed.",
      });
      return;
    }

    onFileSelect(selectedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) handleFile(droppedFile);
  };

  const handleChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) handleFile(selectedFile);
  };

  const renderFilePreview = () => {
    if (!showPreview || !file) return null;

    let fileUrl;
    if (file instanceof File) {
      fileUrl = URL.createObjectURL(file);
    } else if (typeof file === "string") {
      fileUrl = `${process.env.REACT_APP_BASE_URL}/${file}`;
    } else {
      return null;
    }

    const extension = file.name?.split(".").pop()?.toLowerCase() || "";

    if (file.type?.startsWith("image/") || ["jpg", "jpeg", "png", "gif"].includes(extension)) {
      return (
        <div className="mt-2">
          <img
            src={fileUrl}
            alt="Preview"
            style={{ width: "100px", height: "auto", borderRadius: "8px" }}
          />
        </div>
      );
    }

    return (
      <div className="mt-2">
        📎 {file.name || file}
        <br />
        <a
          href={fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()} // Prevent opening file picker when clicking the link
        >
          View / Download
        </a>
      </div>
    );
  };

  return (
    <div
      className={`border rounded p-3 text-center ${dragging ? "bg-light" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      style={{ cursor: "pointer", minHeight: "100px" }}
    >
      <input
        id={inputId}
        ref={fileInputRef}
        type="file"
        accept={allowedTypes.join(",")}
        onChange={handleChange}
        style={{ display: "none" }}
      />
      <p className="mb-0">
        {file ? "Click or drag to replace file" : "Click or drag to upload file"}
      </p>
      {renderFilePreview()}
    </div>
  );
};

export default DragDropFileUpload;
