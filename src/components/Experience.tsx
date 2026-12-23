"use client";

import { useEffect } from "react";
import { startExperience } from "@/lib/experience";

/** Boots the WebGL scroll story once the page markup is in the DOM. */
export function Experience() {
  useEffect(() => startExperience(), []);
  return null;
}
