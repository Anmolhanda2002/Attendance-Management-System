import React, { useCallback, useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import axiosInstance from "./utils/AxiosIntance";
import { useSelector } from "react-redux";
const MAX_FILE_SIZE_MB = 20;

const DragDropFileUpload = ({ onFileSelect, file: fileProp }) => {
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [existingFileName, setExistingFileName] = useState("");
  const [existingFileUrl, setExistingFileUrl] = useState("");
  const theme = useSelector((state) => state.theme);

  useEffect(() => {
    document.body.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    if (typeof fileProp === "string" && fileProp !== "") {
      const fileName = fileProp.split("/").pop();
      setExistingFileName(fileName);
      setExistingFileUrl(`${axiosInstance}/${fileProp}`);
      setFile(null);
    } else if (fileProp instanceof File) {
      setFile(fileProp);
      setExistingFileName("");
      setExistingFileUrl("");
    } else {
      // Clear internal file state when fileProp is null/undefined/empty
      setFile(null);
      setExistingFileName("");
      setExistingFileUrl("");
    }
  }, [fileProp]);

  const onDrop = useCallback(
    (acceptedFiles) => {
      const selectedFile = acceptedFiles[0];
      if (!selectedFile) return;

      const sizeMB = selectedFile.size / (1024 * 1024);
      if (sizeMB > MAX_FILE_SIZE_MB) {
        setError(`File is too large. Max size is ${MAX_FILE_SIZE_MB}MB.`);
        setFile(null);
        return;
      }

      setError("");
      setFile(selectedFile);
      if (onFileSelect) {
        onFileSelect(selectedFile); // Notify parent
      }
    },
    [onFileSelect]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
  });

  return (
    <div
      {...getRootProps()}
      style={{
        border: "2px dashed",
        borderRadius: "8px",
        padding: "30px",
        textAlign: "center",
        cursor: "pointer",
        backgroundColor:
          theme === "dark" ? "#212631" : "rgba(255,255,255,0.7)",
        color: theme === "dark" ? "#fff" : "#000",
        margin: "20px auto",
      }}
    >
      <input {...getInputProps()} />
      {file ? (
        <div>
          <i
            className="bi bi-file-earmark fs-3"
            style={{ marginBottom: "8px" }}
          ></i>
          <p style={{ margin: 0, fontWeight: "bold" }}>{file.name}</p>
          <p style={{ margin: 0 }}>
            {isDragActive
              ? "Drop to replace"
              : "Click to change or drag new file"}
          </p>
        </div>
      ) : existingFileUrl ? (
        <div>
          <i
            className="bi bi-paperclip fs-3"
            style={{ marginBottom: "8px" }}
          ></i>
          <p style={{ margin: 0 }}>
            Existing file:{" "}
            <a href={existingFileUrl} target="_blank" rel="noopener noreferrer">
              {existingFileName}
            </a>
          </p>
          <p style={{ margin: 0 }}>
            {isDragActive
              ? "Drop to replace"
              : "Click to replace or drag new file"}
          </p>
        </div>
      ) : (
        <div>
          <i
            className={`bi bi-cloud-arrow-up fs-3 ${
              isDragActive ? "text-primary" : ""
            }`}
            style={{ display: "block", marginBottom: "8px" }}
          ></i>
          <p style={{ margin: 0 }}>
            {isDragActive
              ? "Drop your file here"
              : "Drag & drop file here, or click to select"}
          </p>
        </div>
      )}
      {error && <p style={{ color: "red", marginTop: "10px" }}>{error}</p>}
    </div>
  );
};

export default DragDropFileUpload;
