import { handleActivity } from "./activity.ts";

Deno.serve((request) => handleActivity(request));
