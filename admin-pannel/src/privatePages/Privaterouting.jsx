import React from "react";
import { Navigate } from "react-router-dom";
import PropTypes from "prop-types";

const PrivateRoute = ({ element: Component, allowedRoles, ...rest }) => {
  const userRole = localStorage.getItem("role");
  const token = localStorage.getItem("token");
  
  if (!token || !userRole || !allowedRoles.includes(userRole)) {
    console.log("Unauthorized access attempt detected.");
    return <Navigate to="/unauthorized" />;
  }
  return <Component {...rest} />;
};

PrivateRoute.propTypes = {
  element: PropTypes.elementType.isRequired,
  allowedRoles: PropTypes.arrayOf(PropTypes.string).isRequired,
};

export default PrivateRoute;
