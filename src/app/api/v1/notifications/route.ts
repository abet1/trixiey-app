import type {NextRequest} from "next/server";
import {pushApi} from "@/server/push/api";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const GET=(request:NextRequest)=>pushApi(request,"status");
export const POST=(request:NextRequest)=>pushApi(request,"unlock");
