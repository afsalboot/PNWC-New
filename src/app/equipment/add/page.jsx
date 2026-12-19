import { redirect } from "next/navigation";

export default function AddEquipmentPage() {
  redirect("/equipment?add=1");
}
