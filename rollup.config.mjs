import commonjs from "@rollup/plugin-commonjs";
import nodeResolve from "@rollup/plugin-node-resolve";
import typescript from "@rollup/plugin-typescript";

const sdPlugin = "com.dutch.dutchdeck.sdPlugin";

export default {
  input: "src/plugin.ts",
  output: { file: `${sdPlugin}/bin/plugin.js`, sourcemap: true },
  plugins: [
    typescript(),
    nodeResolve({ browser: false, exportConditions: ["node"], preferBuiltins: true }),
    commonjs(),
  ],
};
