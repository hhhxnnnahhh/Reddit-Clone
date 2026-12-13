import { io } from "socket.io-client";

// The socket needs the server address without "/api"
// (example: VITE_API_URL=http://localhost:5001/api -> http://localhost:5001)
const apiUrl = import.meta.env.VITE_API_URL || "";
const serverUrl = apiUrl.replace(/\/api\/?$/, "");

// create the socket but connect only in frontend
const socket = io(serverUrl || undefined, { autoConnect: false });

export default socket;
