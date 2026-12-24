import type { Job } from "../preview52/types";
import { ExamFormation } from "./InitialFormation";

export default function BridgeFormation({ job }: { job: Job }) {
  return <ExamFormation job={job} kind="bridge" />;
}
