import { redirect } from "next/navigation";

export default function BulkUploadPage() {
  redirect("/equipment?bulk=1");
}
