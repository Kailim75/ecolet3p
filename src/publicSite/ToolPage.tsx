import { useLocation } from "react-router-dom";
import { pageInfo } from "./meta";
import Tools from "./Tools";

export default function ToolPage() {
  const path = useLocation().pathname.replace(/\/+$/, "");
  return <Tools path={path} title={pageInfo(path).h1} />;
}
