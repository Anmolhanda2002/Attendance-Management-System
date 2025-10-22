import React, { useState } from "react";
import Select from "react-select";
import "./AddUserModal.css"; // external styling for modal

const AddUserModal = ({ show, onClose, onSubmit, options, theme }) => {
  const [selectedOptions, setSelectedOptions] = useState([]);

  if (!show) return null;

  const handleSubmit = () => {
    
    onSubmit(selectedOptions);
    setSelectedOptions([]);
  };

  return (
    <div className="modal-backdrop">
      <div className={`modal-content ${theme === "dark" ? "dark" : ""}`}>
        <h4>Add User</h4>
        <Select
          isMulti
          value={selectedOptions}
          options={[{ value: "all", label: "All" }, ...options]}
          onChange={setSelectedOptions}
          styles={{
            control: (base) => ({
              ...base,
              backgroundColor: theme === "dark" ? "#2C353D" : "#fff",
              borderColor: theme === "dark" ? "#666" : "#ccc",
              color: theme === "dark" ? "#fff" : "#000",
            }),
            menu: (base) => ({
              ...base,
              backgroundColor: theme === "dark" ? "#2C353D" : "#fff",
              color: theme === "dark" ? "#fff" : "#fff",
            }),
            input: (base) => ({
              ...base,
              color: theme === "dark" ? "#fff" : "#000", // Set text input color based on theme
            }),
            option: (base, state) => ({
              ...base,
              backgroundColor: state.isSelected
                ? theme === "dark"
                  ? "#666"
                  : "#ddd"
                : theme === "dark"
                  ? "#2C353D"
                  : "#fff",
              color: theme === "dark" ? "#fff" : "#000",
              ":hover": {
                backgroundColor: theme === "dark" ? "#000" : "#eee",
              },
            }),
          }}
        />

        <div className="modal-actions">
          <button onClick={onClose} className="btn cancel">
            Cancel
          </button>
          <button onClick={handleSubmit} className="btn submit ">
            Add
          </button>
        </div>
      </div>
    </div>

    
  );
};

export default AddUserModal;
