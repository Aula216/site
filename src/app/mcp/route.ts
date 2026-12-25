import { libraryMcp } from "@/features/mcp/server";

export const POST = (request: Request) => libraryMcp.fetch(request);
