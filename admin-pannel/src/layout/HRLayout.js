import React from 'react'
import { AppContent, AppSidebar, AppFooter, AppHeader } from '../components/index'
import "../scss/css/ADDDepartment&Designation.css";
import "../scss/css/button.css";
import "../scss/css/HeaderDiv.css";
import "../scss/css/MultiForm.css";
import "../scss/css/SingleForm.css";
import "../scss/css/table.css";
const HRLayout = () => {
  return (
    <div>
      <AppSidebar />
      <div className="wrapper d-flex flex-column min-vh-100">
        <AppHeader />
        <div className="body flex-grow-1">
          <AppContent/>
        </div>
        <AppFooter />
      </div>
    </div>
  )
}

export default HRLayout
