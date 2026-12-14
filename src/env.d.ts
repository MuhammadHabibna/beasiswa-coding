/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />
import type { SupabaseClient, User } from '@supabase/supabase-js';

declare namespace App {
  interface Locals {
    supabase: SupabaseClient | null;
    user: User | null;
    isAdmin: boolean;
    isSuspended: boolean;
    mustChangePassword: boolean;
    entitlements: string[];
    clientIp: string;
    clientIpMasked: string;
    clientIpHash: string;
    deviceHash: string;
    deviceBlocked: boolean;
    deviceBlockReason: string;
  }
}
