"use client";
import { createClient } from "@supabase/supabase-js";
import { SB_KEY, SB_URL } from "./config";
export const sb = createClient(SB_URL, SB_KEY);
