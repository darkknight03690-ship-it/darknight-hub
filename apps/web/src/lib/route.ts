import type { Route } from "next";

export function route(path: string): Route {
  return path as Route;
}
