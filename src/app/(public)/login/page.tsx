import {redirect} from "next/navigation";

// Old bookmarks can include a retired invitation fragment. Drop it on arrival.
export default function Login() {
  redirect("/#");
}
