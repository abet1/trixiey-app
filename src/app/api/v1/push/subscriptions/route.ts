import type {NextRequest} from "next/server";
import {pushApi} from "@/server/push/api";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const POST=(request:NextRequest)=>pushApi(request,"save");
export const DELETE=(request:NextRequest)=>pushApi(request,"disable");
