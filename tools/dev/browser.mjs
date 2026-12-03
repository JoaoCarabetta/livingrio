/** Headed Chromium with the real GPU (or headless software rendering with LB_HEADLESS=1). On WSL it routes GL through d3d12; LB_LIBS adds a folder of shared libraries if needed. */
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const wsl = existsSync('/dev/dxg'), libs = process.env.LB_LIBS ?? fileURLToPath(new URL('../../.geo/chromelibs/usr/lib/x86_64-linux-gnu', import.meta.url));
// LB_CHROME=/path/to/chrome picks a browser binary; LB_HEADLESS=1 renders in software (SwiftShader) for machines without a display or GPU: slow, but the same image
const soft = process.env.LB_HEADLESS === '1';
export const launch = (w = 1600, h = 900, extra = []) => chromium.launch({ ...(process.env.LB_CHROME ? { executablePath: process.env.LB_CHROME } : { channel: 'chromium' }), headless: soft, args: [...(soft ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=gl']), '--ignore-gpu-blocklist', '--no-sandbox', `--window-size=${w},${h}`, ...extra], env: { ...process.env, ...(wsl ? { GALLIUM_DRIVER: 'd3d12', MESA_D3D12_DEFAULT_ADAPTER_NAME: 'NVIDIA', MESA_LOADER_DRIVER_OVERRIDE: 'd3d12' } : {}), LD_LIBRARY_PATH: [existsSync(libs) ? libs : '', wsl ? '/usr/lib/wsl/lib' : '', process.env.LD_LIBRARY_PATH ?? ''].filter(Boolean).join(':') } });
