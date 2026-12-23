import { Navigate, useLocation } from "react-router-dom";
import { commercialPage, courseHome } from "./courseLinks";

// L'ancien lien « mobilité » doit ouvrir les stages Taxi du planning,
// même si le visiteur n'a pas encore choisi de département.
export default function MobilityRedirect() {
  const { pathname, search } = useLocation();
  const to = courseHome(search, commercialPage(pathname, search)?.project);
  return <Navigate to={to + "#planning"} replace />;
}
