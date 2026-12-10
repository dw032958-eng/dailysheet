import "./styles/app.css";
import { mount } from "./ui/app";

const root = document.getElementById("app");
if (!root) throw new Error("#app 不存在");
mount(root);
