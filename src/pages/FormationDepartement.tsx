import Local from "@/publicSite/Local";
import { pageInfo } from "@/publicSite/meta";
import { useLocation } from "react-router-dom";

export default function FormationDepartement() {
  const path = useLocation().pathname.replace(/\/+$/, "");
  const title = pageInfo(path).h1;
  return <Local path={path} title={title} />;
}
