import React from 'react'
import { useLocation, Link } from 'react-router-dom'
import routes from '../routes/routes'
import EmployeeRoutes from '../routes/employeeroutes'
import HrRoutes from '../routes/HrRoute'
import './appoldBreadcrub.css'
import { CBreadcrumb, CBreadcrumbItem } from '@coreui/react'

const AppBreadcrumb = () => {
  const currentLocation = useLocation().pathname

  // Combine all route arrays
  const allRoutes = [...routes, ...EmployeeRoutes, ...HrRoutes]

  // Find route name for dynamic or static path
  const getRouteName = (pathname, routes) => {
    for (const route of routes) {
      const routeRegex = new RegExp(
        '^' + route.path.replace(/:\w+/g, '[^/]+') + '$'
      )
      if (routeRegex.test(pathname)) return route.name
    }
    return null
  }

  // Build breadcrumb list
  const getBreadcrumbs = (location) => {
    const breadcrumbs = []
    const segments = location.split('/').filter((seg) => seg !== '')

    segments.reduce((prev, curr, index) => {
      const path = `${prev}/${curr}`
      const name = getRouteName(path, allRoutes)

      if (name) {
        breadcrumbs.push({
          pathname: path,
          name,
          active: index === segments.length - 1,
        })
      }

      return path
    }, '')

    return breadcrumbs
  }

  const breadcrumbs = getBreadcrumbs(currentLocation)

  return (
    <CBreadcrumb className="my-2 px-2">
      <CBreadcrumbItem>
        <Link to="/" className="text-decoration-none text-muted">Home</Link>
      </CBreadcrumbItem>
      {breadcrumbs.map((breadcrumb, index) => (
        <CBreadcrumbItem key={index} active={breadcrumb.active}>
          {breadcrumb.active ? (
            breadcrumb.name
          ) : (
            <Link to={breadcrumb.pathname} className="text-decoration-none text-muted">
              {breadcrumb.name}
            </Link>
          )}
        </CBreadcrumbItem>
      ))}
    </CBreadcrumb>
  )
}

export default React.memo(AppBreadcrumb)
