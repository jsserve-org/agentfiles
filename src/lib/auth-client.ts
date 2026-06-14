"use client";

import { createAuthClient } from "better-auth/react";

// baseURL is omitted on purpose: the client defaults to the current origin,
// which is correct in every deployment without a build-time-inlined value.
export const authClient = createAuthClient();

export const { signIn, signUp, signOut, useSession } = authClient;
