import { readFeedbackContent } from "../_shared/content.ts";
import { handleList } from "./handler.ts";

Deno.serve((request) => handleList(request, readFeedbackContent));
