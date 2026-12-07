import commonjs from "@rollup/plugin-commonjs";
import nodeResolve from "@rollup/plugin-node-resolve";
import typescript from "@rollup/plugin-typescript";
import { cpSync } from "node:fs";

const sdPlugin = "com.dutch.dutchdeck.sdPlugin";

export default {
  input: "src/plugin.ts",
  output: { file: `${sdPlugin}/bin/plugin.js`, sourcemap: true },
  plugins: [
    typescript(),
    nodeResolve({ browser: false, exportConditions: ["node"], preferBuiltins: true }),
    commonjs(),
    // Ship the Claude Code bridge scripts inside the plugin, so installing the
    // .streamDeckPlugin file is all that's needed (no repo clone on disk).
    { name: "copy-bridges", writeBundle: () => cpSync("bridge", `${sdPlugin}/bridge`, { recursive: true }) },
  ],
};
