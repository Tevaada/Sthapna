import {
  WifiOff,
  ServerCrash,
  ShieldAlert,
  FileQuestion,
  Clock,
  CircleAlert,
  LogIn,
} from "lucide-react";

export const ERROR_STATES = {
  network: {
    icon: WifiOff,
    title: "Connection lost",
    description:
      "Unable to connect to the server. Check your connection and try again.",
  },

  server: {
    icon: ServerCrash,
    title: "Server unavailable",
    description:
      "The server could not process your request. Please try again later.",
    errorCode: 503,
  },

  unauthorized: {
    icon: LogIn,
    title: "Login required",
    description:
      "Please log in to continue accessing this content.",
    errorCode: 401,
  },

  forbidden: {
    icon: ShieldAlert,
    title: "Access denied",
    description:
      "You do not have permission to access this content.",
    errorCode: 403,
  },

  notFound: {
    icon: FileQuestion,
    title: "Content not found",
    description:
      "The requested content does not exist or may have been removed.",
    errorCode: 404,
  },

  timeout: {
    icon: Clock,
    title: "Request timed out",
    description:
      "The request took too long to complete. Please try again.",
  },

  unexpected: {
    icon: CircleAlert,
    title: "Something went wrong",
    description:
      "An unexpected error occurred. Please try again.",
  },
};

export function getErrorState(type) {
  return ERROR_STATES[type] ?? ERROR_STATES.unexpected;
}