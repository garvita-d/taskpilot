import { Plan } from "../model/User";

// null = unlimited. JSON cannot carry Infinity, so null is easier to send to the client.
export const PROJECT_LIMITS: Record<Plan, number | null> = {
  free: 3,
  pro: null,
};
