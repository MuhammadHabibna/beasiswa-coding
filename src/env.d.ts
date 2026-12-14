/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />
import type { SupabaseClient, User } from '@supabase/supabase-js';

declare namespace App {
  interface Locals {
    supabase: SupabaseClient | null;
    user: User | null;
    isAdmin: boolean;
    entitlements: string[];
    clientIp: string;
    deviceHash: string;
    deviceBlocked: boolean;
    deviceBlockReason: string;
  }
}
