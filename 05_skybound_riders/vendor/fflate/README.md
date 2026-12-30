# fflate 0.8.4

[fflate](https://github.com/101arrowz/fflate) by Arjun Barrett is distributed under the [MIT license](LICENSE). This directory contains the original license and an ESM build containing only the `gunzipSync` export used by the legacy Safari map worker. No external service or package installation is needed to play.

Source archive: [npm fflate 0.8.4](https://registry.npmjs.org/fflate/-/fflate-0.8.4.tgz)
npm integrity: `sha512-31zLjOeUJqsPvFbeH42HtJbWsD1yuoqmx8qkBr34rC7FbWbN8R8wdFydoXLcT2zM+LjOdXZxUQ6e7lcub5vuoQ==`

To reproduce in a separate build directory with esbuild 0.25.12, unpack the npm archive and run

```sh
cp package/LICENSE LICENSE
echo "export {gunzipSync} from './package/esm/browser.js';" > entry.js
esbuild entry.js --bundle --format=esm --target=safari16 --minify-syntax --legal-comments=none --banner:js='/*! fflate 0.8.4 | MIT | Copyright (c) 2026 Arjun Barrett | See LICENSE */' --outfile=gunzip.js
```
