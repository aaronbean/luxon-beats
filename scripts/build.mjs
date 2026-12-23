import { mkdir } from 'node:fs/promises';
import { rollup } from 'rollup';

const bundle = await rollup({
    input: 'src/index.js',
    external: [ 'luxon' ],
});

try {
    await mkdir('dist', { recursive: true });
    await bundle.write({
        file: 'dist/index.js',
        format: 'umd',
        name: 'luxonBeats',
        exports: 'named',
        globals: { luxon: 'luxon' },
    });
    await bundle.write({
        file: 'dist/index.mjs',
        format: 'es',
    });
} finally {
    await bundle.close();
}
