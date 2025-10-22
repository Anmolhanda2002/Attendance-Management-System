import React from "react";
import { useLocation } from "react-router-dom";
import routes from "../routes/routes";
import EmployeeRoutes from "../routes/employeeroutes";
import HrRoutes from "../routes/HrRoute";
import { CBreadcrumb, CBreadcrumbItem } from "@coreui/react";
import "./AppBreadCrumb.css"
const AppBreadcrumb = () => {
  const currentLocation = useLocation().pathname;
  const allRoutes = [...routes, ...EmployeeRoutes, ...HrRoutes];

  const getRouteName = (pathname, routes) => {
    for (const route of routes) {
      const routeRegex = new RegExp(
        "^" + route.path.replace(/:\w+/g, "[^/]+") + "$"
      );
      if (routeRegex.test(pathname)) {
        return route.name;
      }
    }
    return false;
  };

  const getBreadcrumbs = (location) => {
    const breadcrumbs = [];
    location.split("/").reduce((prev, curr, index, array) => {
      const currentPathname = `${prev}/${curr}`;
      const routeName = getRouteName(currentPathname, allRoutes);
      if (routeName) {
        breadcrumbs.push({
          pathname: currentPathname,
          name: routeName,
          active: index + 1 === array.length,
        });
      }
      return currentPathname;
    });
    return breadcrumbs;
  };

  const breadcrumbs = getBreadcrumbs(currentLocation);

  return (
    <CBreadcrumb className="my-0">
      {breadcrumbs.map((breadcrumb, index) => (
        <CBreadcrumbItem
          key={index}
          className="breadcrumb-item-text"
      
          {...(breadcrumb.active
            ? { active: true }
            : { href: breadcrumb.pathname })}
        >
          {breadcrumb.name}
        </CBreadcrumbItem>
      ))}
    </CBreadcrumb>
  );
};

export default React.memo(AppBreadcrumb);
