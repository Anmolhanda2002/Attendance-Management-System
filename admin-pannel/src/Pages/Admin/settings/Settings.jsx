import React, { useState, useEffect, useRef } from "react";
import axiosInstance from "../../../components/utils/AxiosIntance";
import getSwalTheme from "../../../utils/Swaltheme";
import "./Setting.css";

const Settings = () => {
  const [logDeleteDuration, setLogDeleteDuration] = useState("");
  const [editMode, setEditMode] = useState(false);
  const inputRef = useRef(null);
  const containerRef = useRef(null);
  const Swal = getSwalTheme();

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await axiosInstance.get("/admin/getlogssetting");
        setLogDeleteDuration(response.data.value);
      } catch (error) {
        console.error("Error fetching settings:", error);
      }
    };
    fetchSettings();
  }, []);

  const handleEditClick = () => {
    setEditMode(true);
    inputRef.current.focus();
  };

  const handleCancelClick = () => {
    setEditMode(false);
  };

  const handleSaveClick = async () => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "Do you really want to update the number of logs to keep?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, update it!",
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      try {
        await axiosInstance.put("/admin/logsettingsvalue", {
          value: logDeleteDuration,
        });

        setEditMode(false);

        Swal.fire({
          icon: "success",
          title: "Updated!",
          text: "Number of logs to keep has been updated successfully.",
          timer: 2000,
          showConfirmButton: false,
          toast: true,
          position: "top-end",
        });
      } catch (error) {
        console.error("Error saving setting:", error);

        Swal.fire({
          icon: "error",
          title: "Error",
          text: "There was a problem updating the setting.",
        });
      }
    }
  };

  return (
    <div className="settings-container" ref={containerRef}>
      <h2 className="settings-heading">Settings</h2>
      <div className="settings-field">
        <label className="settings-label">Number of logs to keep</label>
        <input
          ref={inputRef}
          className={`settings-input ${editMode ? "editing" : ""}`}
          type="number"
          value={logDeleteDuration}
          readOnly={!editMode}
          onChange={(e) => setLogDeleteDuration(e.target.value)}
        />
        {!editMode && (
          <button className="settings-button edit" onClick={handleEditClick}>
            Edit
          </button>
        )}
        {editMode && (
          <div className="settings-edit-actions">
            <button className="settings-button save" onClick={handleSaveClick}>
              Save
            </button>
            <button
              className="settings-button cancel"
              onClick={handleCancelClick}
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;
