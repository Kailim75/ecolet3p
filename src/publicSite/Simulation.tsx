import { mountDialog } from "@/course/CourseDialog";
import { AlmaSimulationModal } from "@/pages/FormuleSoiree";
export function showSimulation(target: HTMLElement, done: () => void) {
  mountDialog(target, done, close => <AlmaSimulationModal open onClose={close} />);
}
